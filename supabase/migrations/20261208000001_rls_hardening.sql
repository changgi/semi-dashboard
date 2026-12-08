-- ═══════════════════════════════════════════════════════════════════════════
-- 20261208000001_rls_hardening.sql
-- semi-dashboard (SEMI TERMINAL) — RLS 잠금 + anon 쓰기 차단
--
-- 왜: 2026-08 부터 Supabase 가 rls_disabled_in_public (Critical) 경고를 반복했고,
--     2026-12-08 실측에서 개인 자산 테이블 23개가 RLS 없이 열려 있었다.
--     journal_* 4개는 "FOR ALL USING (true)" 정책이라 anon 키로 삭제까지 가능했다.
--
-- 무엇:
--   1) public 스키마의 모든 테이블에 RLS 를 켠다
--   2) anon / authenticated 의 쓰기 권한(INSERT·UPDATE·DELETE·TRUNCATE)을 회수한다
--   3) anon·public 역할의 쓰기 정책을 전부 제거한다
--   4) 개인 자산 테이블은 anon 읽기까지 닫는다 (정책 제거 + SELECT 회수)
--   5) 시장 데이터 테이블에만 공개 읽기 정책을 (없을 때만) 만든다
--   6) security definer 로 RLS 를 우회하던 뷰에 security_invoker 를 켠다
--
-- 안전:
--   · DDL 만 한다. DELETE/TRUNCATE/DROP TABLE 이 없다. 데이터는 건드리지 않는다.
--   · 여러 번 실행해도 같은 결과가 된다(멱등).
--   · 이 앱의 화면은 Supabase 에 직접 붙지 않는다. 모든 읽기·쓰기는 /api/* 가
--     service_role 로 수행하므로(RLS 우회), 아래 잠금 뒤에도 화면은 그대로 동작한다.
--
-- 적용: Supabase 대시보드 → SQL Editor 에 이 파일 전체를 붙여 실행.
--       적용 전후 확인 절차는 docs/SECURITY-RLS.md 참고.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

-- ── 1. 모든 public 테이블에 RLS 켜기 ───────────────────────────────────────
do $$
declare
  r record;
  n integer := 0;
begin
  for r in
    select c.relname
    from pg_class c
    join pg_namespace ns on ns.oid = c.relnamespace
    where ns.nspname = 'public'
      and c.relkind = 'r'
      and c.relrowsecurity = false
    order by c.relname
  loop
    execute format('alter table public.%I enable row level security', r.relname);
    raise notice 'RLS enabled: %', r.relname;
    n := n + 1;
  end loop;
  raise notice 'RLS 새로 켠 테이블: % 개', n;
end $$;

-- ── 2. anon / authenticated 쓰기 권한 회수 (SELECT 만 남긴다) ──────────────
do $$
declare
  r record;
begin
  for r in
    select c.relname
    from pg_class c
    join pg_namespace ns on ns.oid = c.relnamespace
    where ns.nspname = 'public' and c.relkind = 'r'
    order by c.relname
  loop
    execute format('revoke insert, update, delete, truncate, references, trigger on public.%I from anon', r.relname);
    execute format('revoke insert, update, delete, truncate, references, trigger on public.%I from authenticated', r.relname);
    execute format('grant select on public.%I to anon, authenticated', r.relname);
  end loop;
end $$;

-- ── 3. anon·public 역할의 쓰기 정책 제거 (SELECT 정책만 남긴다) ────────────
do $$
declare
  p record;
  n integer := 0;
begin
  for p in
    select policyname, tablename
    from pg_policies
    where schemaname = 'public'
      and cmd <> 'SELECT'
      and (roles && array['anon', 'public']::name[])
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
    raise notice 'dropped write policy %.%', p.tablename, p.policyname;
    n := n + 1;
  end loop;
  raise notice '제거한 쓰기 정책: % 개', n;
end $$;

-- ── 4. 개인 자산 테이블은 anon 읽기까지 닫는다 ────────────────────────────
do $$
declare
  private_tables text[] := array[
    'portfolio_holdings',
    'portfolio_trades',
    'portfolio_decisions',
    'journal_trades',
    'journal_daily_snapshots',
    'journal_signal_tracking',
    'journal_weekly_reviews',
    'price_alerts',
    'price_alert_triggers',
    'investment_theses',
    'thesis_daily_scores',
    'thesis_postmortem',
    'thesis_signal_observations',
    'thesis_signals_catalog',
    'trade_journal',
    'smart_alerts',
    'smart_alerts_history',
    'alerts',
    'research_findings',
    'notifications'
  ];
  p record;
  t text;
begin
  for p in
    select policyname, tablename
    from pg_policies
    where schemaname = 'public'
      and cmd = 'SELECT'
      and tablename = any(private_tables)
      and (roles && array['anon', 'public', 'authenticated']::name[])
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
    raise notice 'dropped read policy %.%', p.tablename, p.policyname;
  end loop;

  foreach t in array private_tables
  loop
    if exists (
      select 1 from pg_class c join pg_namespace ns on ns.oid = c.relnamespace
      where ns.nspname = 'public' and c.relkind = 'r' and c.relname = t
    ) then
      execute format('revoke all on public.%I from anon', t);
      execute format('revoke all on public.%I from authenticated', t);
    end if;
  end loop;
end $$;

-- ── 5. 시장 데이터 테이블에만 공개 읽기 정책 (없을 때만 생성) ─────────────
do $$
declare
  public_tables text[] := array[
    'tickers', 'quotes', 'price_history', 'news', 'news_sentiment_daily',
    'predictions', 'analysis_snapshots', 'trading_signals', 'alert_triggers',
    'macro_history', 'macro_forecasts', 'correlation_matrix', 'correlation_snapshots',
    'fundamentals', 'market_regime_history', 'data_quality_daily', 'data_snapshots',
    'cron_runs', 'fetch_log', 'earnings_reactions', 'forecast_accuracy', 'agent_opinions',
    'pattern_library', 'strategy_backtest'
  ];
  t text;
  has_read boolean;
begin
  foreach t in array public_tables
  loop
    if not exists (
      select 1 from pg_class c join pg_namespace ns on ns.oid = c.relnamespace
      where ns.nspname = 'public' and c.relkind = 'r' and c.relname = t
    ) then
      continue;
    end if;

    select exists (
      select 1 from pg_policies
      where schemaname = 'public' and tablename = t and cmd = 'SELECT'
        and (roles && array['anon', 'public', 'authenticated']::name[])
    ) into has_read;

    if not has_read then
      execute format('create policy %I on public.%I for select to anon, authenticated using (true)', t || '_read_public', t);
      raise notice 'public read policy created: %', t;
    end if;

    execute format('grant select on public.%I to anon, authenticated', t);
  end loop;
end $$;

-- ── 6. 뷰가 RLS 를 우회하지 않게 (security definer view 차단) ─────────────
do $$
declare
  v text;
begin
  foreach v in array array[
    'v_dashboard', 'macro_daily', 'agent_opinions_daily', 'portfolio_decisions_daily',
    'system_health', 'symbol_data_completeness', 'forecast_performance_summary'
  ]
  loop
    begin
      execute format('alter view public.%I set (security_invoker = true)', v);
      raise notice 'security_invoker on: %', v;
    exception
      when undefined_object then raise notice 'view 없음(건너뜀): %', v;
      when undefined_table then raise notice 'view 없음(건너뜀): %', v;
      when others then raise notice 'view 설정 건너뜀: % (%)', v, sqlerrm;
    end;
  end loop;
end $$;

commit;

-- ═══════════════════════════════════════════════════════════════════════════
-- 적용 후 확인 (결과가 기대와 같은지 눈으로 본다)
--   ① RLS 가 꺼진 테이블은 0행이어야 한다
--   ② anon 쓰기 정책은 0행이어야 한다
--   ③ 개인 테이블에 anon 이 붙은 정책은 0행이어야 한다
-- ═══════════════════════════════════════════════════════════════════════════

-- ①
select c.relname as table_without_rls
from pg_class c
join pg_namespace ns on ns.oid = c.relnamespace
where ns.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity = false
order by 1;

-- ②
select tablename, policyname, cmd
from pg_policies
where schemaname = 'public'
  and cmd <> 'SELECT'
  and (roles && array['anon', 'public']::name[])
order by 1, 2;

-- ③
select tablename, policyname, cmd
from pg_policies
where schemaname = 'public'
  and tablename in ('portfolio_holdings','portfolio_trades','portfolio_decisions','journal_trades',
                    'journal_daily_snapshots','journal_signal_tracking','journal_weekly_reviews',
                    'price_alerts','price_alert_triggers','investment_theses','trade_journal',
                    'alerts','notifications','research_findings')
  and (roles && array['anon', 'public']::name[])
order by 1, 2;
