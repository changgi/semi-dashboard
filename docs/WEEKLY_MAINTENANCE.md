# 주간 유지보수 (WEEKLY_MAINTENANCE.md)

> 매주 한 번, 사람이 아니라 **에이전트가 돌려도 되는** 점검 목록. 결과는 숫자로 적는다(예: "95 → 88 KB").
> 규칙: 읽고 재는 것만 자동으로 한다. **커밋 · 푸시 · 배포 · 삭제는 사람의 승인 뒤에** 한다.
> 마지막 기준선(2026-12-25 실측): `npm test` 24/24 · type-check 0오류 · lint 0오류(경고 3) · API 라우트 118 · 컴포넌트 116 · CI(`deploy-prebuilt`) 최근 9회 성공분 p90 약 1.8분.
> 최종 갱신: 2026-12-25

## 체크리스트

- [ ] **죽은 코드(dead code)** — 아무도 부르지 않는 컴포넌트·함수·내보내기 목록과 줄 수. `grep -rn "export " lib components | …` 와 `npx tsc --noEmit --noUnusedLocals` 결과, 그리고 `app/page.tsx` 에서 import 되지 않는 `components/*Panel.tsx` 수
- [ ] **안 쓰는 의존성** — `package.json` 의 `dependencies`·`devDependencies` 중 `app/`·`components/`·`lib/`·`scripts/`·`tests/` 어디서도 import 되지 않는 패키지 수 (`grep -rn "from \"<pkg>\"" app components lib scripts tests`)
- [ ] **불안정 테스트(flaky)** — `for i in 1 2 3; do npm test; done` 세 번의 `# pass`·`# fail` 수와 결과가 바뀐 시험 이름(기준: 24/24 세 번 같아야 함)
- [ ] **CI 시간** — `gh run list -R changgi/semi-dashboard --workflow deploy-prebuilt.yml --limit 10 --json createdAt,updatedAt,conclusion` 으로 성공 실행의 p90 분을 재고 지난주와 비교(예산 `ci_p90_minutes` ≤ 5)
- [ ] **번들 · 저장소 용량** — `.next` 빌드 산출물 합계와 큰 파일 TOP 5(`find .next -type f -printf '%s %p\n' | sort -rn | head -5`), `.git` 크기, `public/` 자산(폰트 4개 약 182KB)의 증가분. `.next/cache` 는 gitignore 대상이라 저장소 용량에서 뺀다
- [ ] **문서 최신화** — `python3 scripts/verify_doc_sync.py --gate`(어긋남 0), `README.md`·`docs/PRODUCT.md`·`DESIGN.md`·`docs/SECURITY.md` 의 라우트 수·시험 수·명령이 코드와 맞는지, `docs/SECURITY-RLS.md` 의 남은 일이 아직 유효한지
- [ ] **의존성 · 보안** — `npm audit --omit=dev` 취약점 수, `npm outdated` 로 메이저 1개 이상 뒤진 패키지, `git diff` 에 `.env*`·비밀 키(`sk-`·`ghp_`·`AIza` 등) 섞임 0건, CI `gitleaks` 결과
- [ ] **남겨 둔 표시** — 코드의 `TODO` · `FIXME` · 임시 주석 개수(`grep -rn "TODO\|FIXME" app components lib | wc -l`, 기준선 3)와 늘어난 것
- [ ] **크래시 · 오류 로그** — Vercel 함수 오류·`system_health`·`cron_runs` 에서 지난주 반복 오류 상위 3개와 마지막 성공 시각(`curl -s https://semi-dashboard.vercel.app/api/health` 의 `summary.critical`·`recent_runs`)

## 보고 형식

| 항목 | 지난주 | 이번 주 | 조치(했나 / 사람이 정할 것) |
|---|---|---|---|
| 시험 통과 | 24/24 | | |
| lint 오류(경고) | 0(3) | | |
| CI p90 분 | 약 1.8 | | |
| 죽은 코드 · 미사용 의존성 | | | |
| TODO · FIXME | 3 | | |
| 번들(웹팩 캐시 제외) | | | |
| 취약점 · 낡은 패키지 | | | |

## 하지 않는 것

- 읽고 재기만 한다 — 파일 삭제, 의존성 제거, 커밋·푸시·배포, 비밀 회전은 사람이 결정한다.
- 측정 명령은 저장소 안 읽기 전용 명령만 쓴다(`npm ci`·`npm run build` 는 검증 단계에서만). 실패를 통과로 적지 않는다.
