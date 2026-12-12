# 보안 · RLS — SEMI TERMINAL

최종 갱신 2026-12-08 · 대상 저장소 `changgi/semi-dashboard` · 라이브 https://semi-dashboard.vercel.app

---

## 1. 2026-12-08 실측한 결함

| # | 결함 | 실측 근거 | 등급 |
|---|---|---|---|
| A | **개인 포트폴리오가 인증 없이 공개** | `curl https://semi-dashboard.vercel.app/api/portfolio` → `200`, 보유 4종목(종목·수량·평단·수익률) 그대로 반환. `/api/portfolio-manage` 도 동일 | Critical |
| B | **개인 자산 변경 API 무인증** | `POST /api/portfolio/add`·`PUT /api/portfolio/update`·`DELETE /api/portfolio/remove`·`/api/portfolio-manage` 가 `createAdmin()`(service_role)으로 곧바로 DB를 고치며 호출자 확인이 없음 → 남이 보유종목을 넣고·바꾸고·비활성화할 수 있음 | Critical |
| C | **RLS 미설정 23개 테이블** | `portfolio_holdings`·`portfolio_trades`·`portfolio_decisions`·`price_alerts`·`investment_theses`·`macro_*` 등. Supabase 가 2026-08 부터 보낸 `rls_disabled_in_public` 경고의 실체 | Critical |
| D | **journal_* 4개가 `FOR ALL USING (true)`** | 정책 이름은 "Allow all for service role" 이지만 `TO` 절이 없어 anon 에도 적용 → anon 키로 조회·삽입·수정·삭제 가능 | Critical |
| E | **`alerts` 에 anon INSERT 허용** | `alerts_insert_all … with check (true)` — 누구나 알림 행 삽입 | High |
| F | **security definer 뷰 7개** | `v_dashboard` 등이 소유자 권한으로 실행되어 RLS 를 우회. `grant select on public.v_dashboard to anon` | High |
| G | **크론 게이트가 헤더 위조로 우회** | 12개 크론 라우트가 `x-vercel-cron: 1` 만으로 통과 → 누구나 크론을 원격 실행(외부 API·LLM 비용 소모) | High |
| H | **무인증 서버 간 연쇄** | `daily-snapshot` 등이 `?source=manual` 로 아무나 실행 가능 | High |

> 참고: anon 키는 클라이언트 번들에 들어 있지 않다(모든 데이터가 `/api/*` 경유).
> 그래서 RLS 를 조여도 **화면은 깨지지 않는다.** 반대로 키가 유출되면 C·D 로 인해
> 개인 자산을 그대로 읽고 지울 수 있었다.

---

## 2. 이번에 넣은 것

### 2-1. 소유자 게이트 (`lib/owner-gate.ts` · `lib/api-guard.ts`)

개인 자산·상태 변경 라우트 55개의 **모든 핸들러 첫 줄**에 `denyUnlessOwner(req)` 를 넣었다(58개 핸들러).
2026-12-12 점검에서 **포트폴리오 파생 라우트 7개**(`/api/todays-focus`·`/api/trade-ideas`·`/api/daily-briefing-v2`·`/api/morning-brief`·`/api/position-guide`·`/api/portfolio-alerts`·`/api/snapshot-archive`)가
개인 테이블을 직접 읽지 않고 내부 호출로 값을 가져와 게이트를 빠져나가던 것을 막았다(실측: 무인증 `GET /api/todays-focus` 가 `portfolioHealth`·`lossPct` 반환).
같은 날 `morning-brief`·`position-guide`·`email-briefing`·`cron/journal-snapshot`·`dashboard-preload` 의 내부 호출에 `internalFetch` 헤더를 붙여,
게이트를 켠 뒤에도 **소유자 화면에서는 포트폴리오가 `$0` 으로 비던 문제**를 함께 고쳤다.
판정 순서:

1. `x-internal-key: <CRON_SECRET>` — 서버 간 호출(`internalFetch`)
2. `OWNER_TOKEN` 이 설정돼 있으면 **그것이 유일한 경계** — `x-owner-token` 헤더 / `Authorization: Bearer` / HttpOnly 쿠키
3. 같은 출처 증명 — `Sec-Fetch-Site: same-origin|none`, `Origin`·`Referer` 호스트 일치
4. 신호 없는 **읽기** + 브라우저 UA → 통과(구형 브라우저·SSR 대비)
5. 그 밖(신호 없는 쓰기, curl, 스크레이퍼) → `401`

게이트를 지나지 못하면 `401 {error:"unauthorized", reason, hint}` 를 돌려주고, 응답 헤더 `x-owner-gate` 에 판정 근거가 남는다.

### 2-2. 크론 게이트

- `denyUnlessCronOrOwner` 를 **검사가 없던 크론 3개**(`daily-snapshot`, `price-alerts-check`, `track-recommendations`)에 추가.
- 12개 크론의 `x-vercel-cron` 단독 신뢰를 `(!process.env.CRON_SECRET && isVercelCron)` 로 바꿈 → `CRON_SECRET` 이 있으면 **Bearer 토큰이 있어야** 실행된다(Vercel Cron 은 이 헤더를 자동으로 보낸다).

### 2-3. 내부 호출 헤더 (`lib/internal-call.ts`)

`daily-snapshot → portfolio-diagnosis` 처럼 서버가 자기 `/api/*` 를 다시 부르는 14곳에 `internalFetch()` 를 붙였다. 없으면 게이트가 크론 연쇄를 401 로 끊는다.

### 2-4. RLS 마이그레이션 (`supabase/migrations/20261208000001_rls_hardening.sql`)

- public 스키마 **모든 테이블**에 RLS 를 켠다(이미 켜진 것은 그대로).
- anon·authenticated 의 **쓰기 권한 회수**(SELECT 만 남김).
- anon·public 역할의 **쓰기 정책 전부 제거**.
- **개인 자산 20개 테이블**은 anon 읽기까지 차단.
- 시장 데이터 테이블에만 공개 읽기 정책을 (없을 때만) 생성.
- 뷰 7개에 `security_invoker = true`.
- `DELETE`·`TRUNCATE`·`DROP TABLE` 없음, 여러 번 실행해도 동일(멱등).
- 끝에 검증 SELECT 3개가 붙어 있다(① RLS 꺼진 테이블 0행 ② anon 쓰기 정책 0행 ③ 개인 테이블 anon 정책 0행).

문법 검증: `pglast` 로 전체 구문 + DO 블록 6개 PL/pgSQL 파싱 통과.

---

## 3. 적용 순서 (창기님이 직접 하는 일)

> 순서를 지켜야 한다. **SQL 을 먼저 돌려도 화면은 살아 있지만**(모든 접근이 service_role),
> 소유자 토큰을 먼저 켜면 로그인 전까지 개인 화면이 401 이 된다.

**① 소유자 토큰 넣고 재배포**
Vercel → semi-dashboard → Settings → Environment Variables →
`OWNER_TOKEN` = 길고 무작위인 값(32자 이상, 예: `openssl rand -hex 24`) → Production·Preview 체크 → Redeploy.

**② 그 브라우저에서 한 번 로그인**
https://semi-dashboard.vercel.app/api/owner-login 을 열고 ①의 값을 입력한다.
→ HttpOnly·Secure·SameSite=Lax 쿠키가 1년 저장되고, 이후 포트폴리오·매매일지·알림 화면이 평소처럼 동작한다.
(휴대폰·PC 각각 한 번씩. 로그아웃은 `DELETE /api/owner-login`)

**③ RLS 마이그레이션 적용**
Supabase 대시보드 → 해당 프로젝트 → SQL Editor → `supabase/migrations/20261208000001_rls_hardening.sql` 전체 붙여넣기 → Run.
맨 아래 검증 SELECT 3개 결과가 모두 **0행**인지 확인.

**④ 확인**
```bash
# 개인 데이터는 이제 막힌다 (401)
curl -s -o /dev/null -w "%{http_code}\n" https://semi-dashboard.vercel.app/api/portfolio
# 공개 시세는 그대로 (200)
curl -s -o /dev/null -w "%{http_code}\n" https://semi-dashboard.vercel.app/api/quotes?symbols=NVDA
# 크론은 계속 돈다 (health 의 recent_runs 가 5분 간격으로 늘어난다)
curl -s https://semi-dashboard.vercel.app/api/health | head -c 300
```

**되돌리기**: 게이트는 코드라 커밋 되돌리기(revert)로 끝난다. RLS 는 `alter table … disable row level security` 로
개별 해제할 수 있지만, 되돌릴 이유가 생기면 먼저 이 문서의 "적용 후 확인"에서 어느 쿼리가 비었는지 본다.

---

## 4. 남은 일 (구조 개선)

- **정식 인증**: 지금은 "한 사람이 쓰는 대시보드"에 맞춘 최소 장치다. 여러 사람이 쓰거나 공개 서비스가 되면 Supabase Auth(이메일 OTP)로 바꾸고, 개인 테이블에 `user_id` + `auth.uid()` 정책을 두는 것이 정답이다. 그때까지 `OWNER_TOKEN` 이 경계다.
- `OWNER_TOKEN` 을 설정하지 않으면 3~5번 규칙(같은 출처 휴리스틱)만 남는다. **빠짐없이 막으려면 반드시 ①을 해야 한다.**
- 크론 라우트 12개 중 `universe-expand`·`portfolio-alerts`·`warehouse-snapshot` 은 `Bearer CRON_SECRET` 만 본다(강한 쪽). `CRON_SECRET` 이 비어 있으면 이 셋은 401 이 되므로, 크론을 돌리려면 이 값도 설정돼 있어야 한다.
- `portfolio_fix_symbols`·`portfolio_refresh_names` 는 `?key=CRON_SECRET` 게이트를 그대로 쓴다(관리용).

---

## 5. 시험

```bash
npx tsx --test tests/owner-gate.test.ts            # 게이트 판정 14건
npx tsx --test tests/route-guard-coverage.test.ts  # 라우트 누락 0건(구조 시험 7건)
npx tsc --noEmit
npx next build
```

`tests/route-guard-coverage.test.ts` 는 **새 라우트가 개인 테이블을 만지거나 포트폴리오 API 를 내부 호출하면서 게이트를 빠뜨리면 깨진다**(2026-12-12 시험 1건 추가).

---

## 6. 마이그레이션 파이프라인 (`.github/workflows/migrate.yml`) — 2026-12-09 정비

이 워크플로는 2026-04-16 생성 이후 **19회 연속 실패**했고 성공 이력이 없었다.

- 마지막 실패(2026-12-08, run `47973895578`)의 원인: `Link project` 단계에서
  `Missing value for flag --project-ref` — 저장소 시크릿 `SUPABASE_PROJECT_REF` 가 비어 있었다.
- 더 근본적인 문제: 이 프로젝트의 **원격 DB 에는 마이그레이션 이력이 없다**
  (대시보드 → Database → Migrations = "Run your first migration"). 스키마는 2026-04 에
  SQL Editor 로 손수 만들어졌기 때문이다. 그래서 ref 만 채우면 `supabase db push` 가
  4월 마이그레이션 15개(`20260416…`~`20260420…`)를 이미 존재하는 스키마에 다시 적용하려다 실패한다.

### 지금의 동작

1. **프로젝트 ref** — `secrets.SUPABASE_PROJECT_REF` → `vars.SUPABASE_PROJECT_REF` → 기본값
   `zhhdbwxlurgozdqesfkp` 순으로 채운다. 시크릿이 비어도 `--project-ref` 누락으로 죽지 않는다.
2. **Preflight** — `SUPABASE_ACCESS_TOKEN`·`SUPABASE_DB_PASSWORD` 가 없으면 CLI 사용법 더미 대신
   무엇을 어디에 넣어야 하는지 출력하고 멈춘다(DB를 건드리지 않는다).
3. **Baseline** — `LEGACY_BASELINE_UNTIL`(`20261201000000`) 이전 마이그레이션을
   `supabase migration repair --status applied` 로 "적용됨" 처리한다. DDL 은 실행하지 않으므로
   이미 있는 스키마에 안전하고, 다시 돌려도 결과가 같다.
4. **Push** — 새 마이그레이션(예: `20261208000001_rls_hardening.sql`)만 `supabase db push`.

### 필요한 GitHub 설정

| 이름 | 종류 | 값 |
|---|---|---|
| `SUPABASE_ACCESS_TOKEN` | Secret | https://supabase.com/dashboard/account/tokens 에서 발급 |
| `SUPABASE_DB_PASSWORD` | Secret | Project Settings → Database → Database password |
| `SUPABASE_PROJECT_REF` | Secret 또는 Variable (선택) | 비우면 기본값 사용 |

> SQL Editor 에서 손으로 적용하는 방식을 계속 쓰려면 이 워크플로를 `workflow_dispatch` 로만
> 실행하면 된다(자동 실행은 `supabase/migrations/**` 를 건드렸을 때만 일어난다).
