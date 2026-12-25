# semi-dashboard (SEMI TERMINAL) — 제품 원칙 (PRODUCT.md)

> 사람과 AI 가 **무엇을 왜 만드는지** 같은 기준으로 판단하게 하는 문서. 바꾸기 전에 읽는다.
> 최종 갱신: 2026-12-25

## 문제 (Problem)

반도체 섹터 개인 투자자가 NVDA·TSM·AVGO·AMD·MU 를 포함한 57종목의 시세·옵션·매크로 지표·뉴스·AI 에이전트 판단·보유 종목·매매 일지를 여러 화면과 스프레드시트에 흩어 놓고 보느라, 장중 판단이 늦고 매매 근거(예측·신호·일지)가 한곳에 남지 않는다. SEMI TERMINAL 은 이 조각들을 한 화면(Next.js 15 App Router + Supabase + Vercel Cron)에 모아, 아침 브리핑부터 장 마감 복기까지 같은 데이터로 판단하게 만든다.

## 사용자 (Users)

- **소유자 1인 — 송창기(반도체 섹터 개인 리서처·투자자)**: 장중 15초 폴링 시세와 히트맵, 옵션·감마 프로파일, 매크로 상관, 뉴스 감성, AI 에이전트 비교, 보유 종목 진단과 리밸런싱 제안을 본다. 개인 자산 화면은 `OWNER_TOKEN` 게이트로 본인만 연다.
- **외부 방문자(공개)**: 개인 데이터 없이 `/welcome` 정적 안내면만 본다. 대시보드 본문·개인 API 는 소유자 전용이다.
- **데이터 공급자(기계)**: Finnhub·Alpha Vantage(시세·뉴스), Supabase(저장·Realtime), Vercel Cron(주기 수집). 사람이 아니다.

## 하지 않는 것 (Non-goals)

- **다중 사용자 서비스가 아니다** — 지금은 한 사람용 대시보드다. 계정·권한은 `OWNER_TOKEN` 하나로 경계를 긋고, 여러 사람이 쓸 단계가 되면 Supabase Auth + `user_id` RLS 로 바꾼다(아직 범위 밖).
- **자동 주문·체결을 하지 않는다** — 증권사 주문 API 를 호출하거나 실제 거래를 실행하지 않는다. 정보 제공과 판단 보조까지다.
- **투자 권유·유료 데이터 재배포가 아니다** — 화면의 수치는 투자 권유가 아니며, Finnhub·Alpha Vantage 약관을 넘는 재배포를 하지 않는다.
- **모바일 네이티브 앱·다국어 서비스화는 지금 범위 밖** — 반응형 웹(390px~1920px)과 영문 전환(`public/i18n.js`)까지를 지원한다.

## 성공 지표 (Success metrics)

숫자로 재고, 아래 명령으로 확인한다(실측 기준 2026-12-25).

| 지표 | 목표 | 확인 방법 |
|---|---|---|
| 보안 회귀 시험 | **24/24 통과** (owner gate 14 · 라우트 가드 7 · secure random 3) | `npm test` |
| 타입 검사 · 린트 | 타입 오류 **0** · ESLint 오류 **0** (경고 ≤ 3) | `npm run type-check` · `npm run lint` |
| 프로덕션 빌드 | `next build` 종료코드 **0**, API 라우트 118개 · 컴포넌트 116개 유지 | `npm run build` |
| 소유자 경계 | 무인증 `/api/portfolio` → **HTTP 401**, `/welcome` → **HTTP 200** | `verify.recipe.json` checks |
| 로컬 기동 시간 | `next start` → `/api/health` 준비 **≤ 5000 ms** (`ready_ms`) | `repo_standard.py run` |
| CI 시간 | `deploy-prebuilt` 성공 실행 p90 **≤ 5분** (최근 9회 실측 p90 약 1.8분) | GitHub Actions 실행 이력 |
| 문서–코드 동기화 | `verify_doc_sync.py --gate` 어긋남 **0** | `python3 scripts/verify_doc_sync.py --gate` |
