# semi-dashboard (SEMI TERMINAL) — 위협 모델 (SECURITY.md)

> 위험을 재는 기준. 기능을 더할 때 **신뢰 경계**를 먼저 본다. 상세 감사는 `agent-guardrail-gate` 스킬을 쓴다.
> 구현 상세와 2026-12-08 실측 결함·조치 이력은 `docs/SECURITY-RLS.md` 에 있다.
> 최종 갱신: 2026-12-25

## 자산 (Assets)

1. **개인 자산 데이터** — `portfolio_holdings` · `portfolio_trades` · `portfolio_decisions` · `journal_*` · `price_alerts` · `investment_theses` 등 개인 테이블 20개. 보유 종목·수량·평단·수익률·매매 일지는 유출 시 금전적 피해가 바로 난다.
2. **비밀 키** — `SUPABASE_SERVICE_ROLE_KEY`(RLS 우회 관리자 키) · `OWNER_TOKEN`(화면·API 소유자 경계) · `CRON_SECRET`(크론·서버 간 호출) · `FINNHUB_API_KEY` · `ALPHA_VANTAGE_API_KEY` · `POLYGON_API_KEY` · Vercel 배포 토큰.
3. **API 요금·크레딧** — Finnhub(60 req/min) · Alpha Vantage(25 req/day) · LLM 호출은 크론이 주기적으로만 돌아야 요금이 유지된다. 무인증 크론 실행은 곧 과금 사고다.
4. **무결성** — 시세·뉴스·예측·신호·에이전트 판단 데이터와 `system_health`·`data_quality_daily` 지표가 곧 사용자의 판단 근거다.

## 행위자 (Actors)

- **소유자(신뢰)** — 한 사람. 브라우저 쿠키 `sb3_owner`(HttpOnly·Secure·SameSite=Lax, 1년) 또는 `x-owner-token` / `Authorization: Bearer` 로 본인임을 증명한다.
- **익명 방문자·스크레이퍼(비신뢰)** — 공개 인터넷. `/welcome` 정적 안내면과 공개 시세만 봐야 한다.
- **Vercel Cron·서버 내부 호출(조건부 신뢰)** — `Authorization: Bearer CRON_SECRET` 또는 `x-internal-key: CRON_SECRET`.
- **외부 데이터 공급자(비신뢰 입력)** — Finnhub·Alpha Vantage 응답, 뉴스 본문, 매크로 지표. 값·형식을 검증 없이 렌더·계산하지 않는다.
- **잘못 움직이는 AI 에이전트(내부)** — 저장소를 수정하는 에이전트. 비밀 커밋·게이트 우회·개인 라우트 추가를 스스로 하지 않도록 시험으로 막는다.
- **공격자** — 무인증 API 호출, 크론 헤더 위조, RLS 우회, 키 유출 시도.

## 신뢰 경계 (Trust boundaries)

| 경계 | 들어오는 것 | 넘지 못하게 하는 장치 |
|---|---|---|
| 브라우저 화면 → API `/api/*` | 쿠키·헤더·요청 본문 | `lib/owner-gate.ts` `evaluateGate` + `lib/api-guard.ts` `denyUnlessOwner` — 개인 자산 라우트 55개·핸들러 58개의 첫 줄. 판정: ① `x-internal-key` ② `OWNER_TOKEN` 설정 시 토큰/쿠키만 ③ 같은 출처(`Sec-Fetch-Site`·`Origin`·`Referer`) ④ 신호 없는 읽기+브라우저 UA ⑤ 그 밖은 401 |
| 외부 → 크론 `/api/cron/*`·관리 라우트 | `x-vercel-cron`·`Authorization` | `CRON_SECRET` 이 있으면 Bearer 토큰 필수(Vercel Cron 은 헤더를 자동 전송). `x-vercel-cron` 단독 신뢰 금지 |
| 서버 → 자기 `/api/*` (내부 호출) | `internalFetch` 헤더 | `x-internal-key: CRON_SECRET` (`lib/internal-call.ts`) — 소유자 게이트를 통과하되 외부에는 안 보인다 |
| API → Supabase | service_role 쿼리 | RLS 마이그레이션 `supabase/migrations/20261208000001_rls_hardening.sql` — public 모든 테이블 RLS, anon/authenticated 쓰기 권한 회수, 개인 20개 테이블 anon 읽기 차단, 뷰 7개 `security_invoker = true` |
| 화면 미들웨어 | 페이지 요청 | `middleware.ts` — `OWNER_TOKEN` 설정 시 `sb3_owner` 쿠키가 없으면 `/welcome` 으로 rewrite (API 는 라우트가 직접 401) |
| 외부 API → 서버 | JSON 응답 | 스키마·숫자 검증, 실패 시 `_soft_failure` 표시 |
| 개발자·에이전트 → GitHub | 커밋·푸시 | `gitleaks-action`(CI), `.gitignore`(`.env*`), RS-10 비밀·개인정보 스캔, `tests/route-guard-coverage.test.ts` 구조 시험 |

## 위협 (Threats · STRIDE)

1. **정보 유출 (Information disclosure)** — *2026-12-08 실측: 무인증 `GET /api/portfolio` 가 보유 4종목을 200으로 반환, RLS 미설정 테이블 23개, `journal_*` 가 `FOR ALL USING (true)`.* 조치: 소유자 게이트 + RLS 강화 마이그레이션 + 라우트 가드 커버리지 시험(24개 중 7개 구조 시험). 회귀 시험 `route-guard-coverage.test.ts` 가 개인 테이블을 만지면서 게이트를 빠뜨린 새 라우트를 빌드 전에 잡는다.
2. **위장 (Spoofing) · 권한 상승 (Elevation of privilege)** — *2026-12-08 실측: 크론 12개가 `x-vercel-cron: 1` 만으로 통과, `security definer` 뷰 7개가 RLS 우회.* 조치: `CRON_SECRET` 이 설정되면 Bearer 필수, 뷰 `security_invoker = true`, 크론 3개(`daily-snapshot`·`price-alerts-check`·`track-recommendations`)에 `denyUnlessCronOrOwner` 추가.
3. **변조 (Tampering)** — 무인증 `POST /api/portfolio/add`·`PUT …/update`·`DELETE …/remove` 가 `createAdmin()`(service_role)으로 DB 를 고치던 결함(2026-12-08). 조치: 모든 개인 자산 쓰기 라우트에 `denyUnlessOwner` 를 첫 줄로 강제하고 `tests/route-guard-coverage.test.ts` 가 "게이트 호출은 핸들러 첫 문장 근처에" 있는지 검사한다.
4. **서비스 거부·요금 소진 (DoS)** — 크론 무단 호출로 Finnhub·Alpha Vantage·LLM 요금을 소진하거나 Vercel 함수 300초 한도를 반복 소모. 조치: 크론 게이트, `vercel.json` `maxDuration: 300` 제한, Supabase 쪽 rate limit 은 아직 없음(남은 일).
5. **비밀 유출 (Credential leak)** — `.env.local`·토큰을 커밋하거나 에이전트가 문서에 실제 값을 적는 경우. 조치: `.gitignore` 의 `.env*`·`*.local`, `.env.example` 은 `your-…` 자리표시자만, CI `gitleaks`, 설계 문서 RS-10(키·주민등록번호·휴대전화 패턴 0).
6. **재현·악용 (Repudiation)** — 요청 판정 근거는 응답 헤더 `x-owner-gate` 에 남고, 크론 실행은 `cron_runs` 테이블에 기록된다. 단, 소유자별 감사 로그는 없다(1인 사용 전제).

알려진 한계(정직 표기): 정식 인증(Supabase Auth)은 아직 없다 — `OWNER_TOKEN` 이 유일한 경계다. `OWNER_TOKEN` 을 설정하지 않으면 같은 출처 휴리스틱만 남으므로 Production 에는 반드시 설정한다. `CRON_SECRET` 이 비면 `universe-expand`·`portfolio-alerts`·`warehouse-snapshot` 은 401 이 된다. `portfolio_fix_symbols`·`portfolio_refresh_names` 는 `?key=CRON_SECRET` 쿼리 게이트를 쓴다(로그 노출 위험이 있어 다음 개선 때 헤더로 옮긴다).

## 비밀 관리 (Secrets)

- 비밀은 **Vercel 환경변수**(Production·Preview)와 GitHub Actions Secrets 에만 둔다. 저장소·문서·커밋·프롬프트에 실제 값을 적지 않는다.
- 로컬은 `.env.local`(gitignore 대상), 템플릿은 `.env.example`(자리표시자만).
- `OWNER_TOKEN`·`CRON_SECRET` 은 `openssl rand -hex 24`·`openssl rand -base64 32` 로 만든 무작위 값, 32자 이상. 값을 바꾸면 재배포하고, 유출이 의심되면 즉시 회전(rotate)한다.
- 소유자 쿠키는 `HttpOnly · Secure · SameSite=Lax`. `safeEqual` 로 상수 시간 비교(`lib/owner-gate.ts`)하고, 쿠키 값은 퍼센트 인코딩을 풀어 비교한다.
- GitHub Actions Secrets: `VERCEL_TOKEN`(이 프로젝트로 범위 제한) · `SUPABASE_ACCESS_TOKEN` · `SUPABASE_DB_PASSWORD` · `SUPABASE_PROJECT_REF`. `VERCEL_ORG_ID`·`VERCEL_PROJECT_ID` 는 비밀이 아닌 식별자다.
- 커밋 전 확인: `git diff --cached | grep -iE 'secret|token|key|password'` 로 값 모양이 새지 않았는지 보고, CI 의 gitleaks 가 같은 일을 한다.

## 취약점 신고 (Reporting)

- **신고 경로**: GitHub 저장소 `changgi/semi-dashboard` 의 **Security → Report a vulnerability**(비공개 취약점 신고, GitHub Security Advisory). 공개 이슈에 재현 방법·실제 데이터를 올리지 않는다.
- **대응 목표**: 접수 확인 3일 이내, 영향 범위와 조치 계획 회신 7일 이내, 수정·비밀 회전과 재현 시험 추가까지 14일 이내(1인 운영 저장소 기준 목표).
- 신고에는 재현 요청·경로·기대/실제 응답과 영향(개인 데이터·키·요금)을 적는다. 실제 키나 개인 보유 종목 값은 붙이지 않는다.
