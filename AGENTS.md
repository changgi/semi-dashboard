# semi-dashboard — 에이전트 공통 규칙

SEMI TERMINAL — 반도체 57종목 개인 리서치 터미널(Next.js 15 App Router · React 19 · Supabase · Vercel Cron). 소유자 1인이 쓰고, 개인 자산 API 는 `OWNER_TOKEN` 게이트로 잠근다.

## 자주 쓰는 명령 (2026-12-25 실측)

```bash
npm ci --no-audit --no-fund
npm test             # 보안 회귀 시험 24개 (owner gate 14 · 라우트 가드 7 · secure random 3)
npm run type-check   # tsc --noEmit — 오류 0
npm run lint         # eslint . — 오류 0 (경고 3)
npm run build        # next build — API 라우트 118 · 컴포넌트 116
python3 scripts/verify_doc_sync.py --gate   # README 수치 ↔ 코드 실물 (어긋남 0)
python3 scripts/gate_selftest.py            # 게이트 결함 주입 자기시험
```

## 이 저장소의 선 (어기면 안 된다)

- 개인 자산 테이블(`portfolio_*` · `journal_*` · `price_alerts` · `investment_theses` · `alerts` 등)을 만지는 API 라우트는 핸들러 첫 줄에 `denyUnlessOwner(req)` 를 둔다 — `tests/route-guard-coverage.test.ts` 가 잡는다.
- 크론 라우트는 `CRON_SECRET` 이 있으면 Bearer 토큰을 요구한다. `x-vercel-cron` 헤더 단독 신뢰 금지.
- 비밀·키·실제 보유 종목 값을 코드·문서·커밋에 넣지 않는다(`.env.local`, Vercel 환경변수만). CI gitleaks 가 확인한다.
- README 의 시험 수·워크플로 수·Next 버전을 바꾸면 `scripts/doc_sync_facts.json` 과 문서를 함께 고친다.
- `deploy-prebuilt.yml` 이 실제 배포 경로다(빌드는 GitHub Actions, Vercel 은 prebuilt 업로드만). `deploy.yml`·`migrate.yml` 은 비활성 상태로 둔다.

<!-- agentic-repo-standard:start -->
## 원칙 문서와 verify (먼저 읽을 것)

판단이 갈리면 아래 문서가 기준이다. 새 기능 · 버그 수정 전에 읽는다.

- `docs/PRODUCT.md` — 무엇을 왜 만드는가, 하지 않는 것, 성공 지표
- `DESIGN.md` — 색 · 글꼴 · 간격 · 컴포넌트 · 접근성 규칙 (`design-md` 스킬)
- `docs/SECURITY.md` — 자산 · 행위자 · 신뢰 경계 · 위협(STRIDE) · 비밀 관리
- `.claude/skills/verify/SKILL.md` — 끝내기 전에 `verify.recipe.json` 대로 **실제로 실행**해 확인한다. 건너뜀은 통과가 아니다.
<!-- agentic-repo-standard:end -->
