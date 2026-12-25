---
name: verify
description: "semi-dashboard 변경이 실제로 동작하는지 E2E로 확인한다. npm ci → next build → next start → HTTP 요청(홈·welcome·health·무인증 401) → 테스트·타입·린트·문서 동기화 → 수치 목표 비교."
---

# verify — 실제로 돌려서 확인한다

변경을 끝냈다고 말하기 전에 이 스킬을 쓴다. 절차와 수치는 같은 폴더의 `verify.recipe.json` 에 있다.
이 저장소는 Next.js 15 App Router + Supabase 라서 단위 테스트만으로는 "화면이 서는지"를 알 수 없다 — 반드시 빌드하고 서버를 띄워 **실제로 실행**한다.

## 규칙

1. 레시피의 `build` → `launch` → `checks` 순서대로 **실제로 실행**한다(npm ci → next build → `npm run start`). 단위 테스트 · 타입 검사만으로 대신하지 않는다.
2. 한 번에 돌리려면: `python3 <툴킷>/skills/agentic-repo-standard/scripts/repo_standard.py run --project . --out out/verify`
   (Node 20+ 를 PATH 에 둔다. 로컬 `npm` 이 없으면 먼저 PATH 를 잡는다.)
3. **건너뜀(skip)은 통과가 아니다.** 서버가 안 떴거나 확인을 못 했으면 FAIL 로 보고한다. `/api/health` 는 Supabase 환경변수가 없으면 `success:false`(soft failure)를 200 으로 돌려주므로, health 확인은 **HTTP 200** 까지만 보증한다.
4. `budgets` 의 숫자 목표(`ready_ms` ≤ 5000)를 넘으면 FAIL 이다. `ci_p90_minutes` 는 이 실행이 직접 재지 못하므로 **못 잰 목표**로 남고 통과로 세지 않는다.
5. 실패하면 고치고 `checks` 를 다시 돌린다. 결과는 `out/verify/verify-report.json` 에 남는다.

## 이 저장소의 확인 항목 (verify.recipe.json)

| 이름 | 명령 | 기대 |
|---|---|---|
| `tests-passed-24` | `npm test` | 24개 통과 (`# pass 24`) |
| `type-check` | `npm run type-check` | 오류 0 |
| `lint` | `npm run lint` | 오류 0 |
| `home-200` | `curl http://127.0.0.1:3000/` | HTTP 200 |
| `welcome-200` | `curl http://127.0.0.1:3000/welcome` | HTTP 200 |
| `health-200` | `curl http://127.0.0.1:3000/api/health` | HTTP 200 |
| `portfolio-unauthorized` | `curl http://127.0.0.1:3000/api/portfolio` | 무인증이면 HTTP 401 (소유자 게이트 회귀) |
| `doc-sync-gate` | `python3 scripts/verify_doc_sync.py --gate` | 어긋남 0 |

## 수치 목표

`budgets` 는 레시피를 고칠 때만 바꾼다. 바꾸면 이유를 한 줄 적는다(예: `ready_ms` 5000 — `next start` 실측 1.4~2.5초 + CI 여유 2배, 2026-12-25).

## 참고

- 포트 3000 이 이미 쓰이면 먼저 그 프로세스를 멈춘다(레시피는 3000 고정).
- `.env.local` 없이도 빌드·기동된다(모든 데이터가 `/api/*` 경유, 실패는 `_soft_failure`). 실제 데이터 확인은 스테이징의 환경변수가 필요하다.
