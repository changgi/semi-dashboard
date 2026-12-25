# semi-dashboard (SEMI TERMINAL) — 디자인 규칙 (DESIGN.md)

> 화면의 색 · 글꼴 · 간격 · 컴포넌트를 이 문서의 토큰만으로 정한다. 상세 점검은 `design-md` 스킬을 쓴다.
> 토큰 원본: `app/globals.css` 의 `:root` · `tailwind.config.ts` · `app/welcome/welcome.module.css`.
> 최종 갱신: 2026-12-25

## 색 (Color)

Bloomberg Terminal 오마주 — 어두운 녹색 검정 바탕에 호박색(amber)을 브랜드 포인트로, 상승은 green, 하락·경고는 red 로만 쓴다. 색은 `var(--…)` 토큰(또는 같은 값의 Tailwind `theme.extend.colors`)으로만 지정한다.

| 토큰 | 값 | 뜻 |
|---|---|---|
| `--bg` | `#0a0e0a` | 문서 바탕 |
| `--bg-panel` | `#0f1411` | 패널 바탕 |
| `--bg-hover` | `#141a15` | 마우스 올림 |
| `--border` / `--border-bright` | `#1f2a20` / `#2d3d2f` | 기본 / 강조 테두리 |
| `--text` | `#c8d4c9` | 본문 |
| `--text-dim` | `#7f9080` | 보조 글자 (WCAG AA 4.5:1 — 기존 `#6b7a6c` 4.28:1 을 교체) |
| `--text-bright` | `#ffffff` | 강조 글자 |
| `--amber` / `--amber-dim` | `#ffb000` / `#8f6400` | 브랜드 포인트 · 섹션 제목 · 포커스 |
| `--green` / `--green-dim` | `#00ff88` / `#00a855` | 상승 · 긍정 |
| `--red` / `--red-dim` | `#ff3860` / `#a02040` | 하락 · 경고 |
| `--cyan` / `--magenta` | `#00d4ff` / `#ff00aa` | 정보 · 보조 액센트 |
| `--grid` | `rgba(255, 176, 0, 0.04)` | 40px 배경 격자 |

주의: `tailwind.config.ts` 의 `text.dim` 은 `#6b7a6c` 로 남아 있으나, 실제 본문은 `globals.css` 의 `--text-dim: #7f9080` 을 쓴다. 새 UI 는 `var(--text-dim)` 을 쓴다.

## 글꼴 (Font)

- **JetBrains Mono** — 기본 UI·숫자(등폭, `font-variant-numeric: tabular-nums`). 저장소에서 직접 서빙하는 woff2 2개(약 56KB).
- **Fraunces** — 헤드라인 세리프(`.serif`, `font-weight: 900`, `letter-spacing: -0.04em`). woff2 2개(약 127KB). 자체 서빙 폰트 4개 합계 약 182KB, 외부 폰트 CDN 요청 0건.
- **Noto Sans KR** — 한글 산문(`.kr`). 폰트 파일은 저장소에 넣지 않고 시스템 서체(`Apple SD Gothic Neo`, `Malgun Gothic`, `Noto Sans CJK KR`)로 폴백한다.
- **크기 단계**: 기본 12px → 한글 산문(`p`·`li`·`dd`·표 설명 `.kr`) 15px/1.55 바닥선 → H3 16px → H2 19px → H1(헤드라인) `clamp(40px, 6.4vw, 84px)`. 라틴 라벨·배지·숫자는 8~11px 미세 활자로 밀도를 유지한다.
- **굵기**: 본문 400 · 라벨/섹션 제목 700 · 스트리밍 헤드라인 900.

## 간격 (Spacing)

- 기본 스케일은 Tailwind 간격(1 = 4px)의 **4px · 8px 배수**다. 패널은 `p-3 sm:p-5`(12px → 20px), 모바일(≤640px)에서는 `.panel { padding: 0.75rem }` 로 고정한다.
- 섹션 제목 `.section-title` 은 `gap: 8px`, 배경 격자는 40px, 아이콘 점(`.pulse-dot`)은 6px, 패널 모서리 표식은 12px.
- 세로 리듬은 패널 사이 12px(모바일)~20px(데스크톱), 섹션 여백은 24~32px 배수로 둔다.
- 390px 화면에서 가로 넘침 0 — `html { overflow-x: clip; overflow-x: hidden }`, `input/select/textarea { min-width: 0 }`, 긴 표는 가로 스크롤 컨테이너 안에서만 넘친다.

## 컴포넌트 (Component)

- **패널 (`.panel`)**: `background: var(--bg-panel)` · `border: 1px solid var(--border)` · 좌상단/우하단 12px 호박색 모서리 표식(`::before`/`::after`). 패널 제목은 `.section-title`(10px, `letter-spacing: .3em`, amber, 앞에 `■`).
- **버튼**: 주 동작은 `bg-[var(--amber)] text-black font-bold` + `hover:bg-[var(--green)]` + `disabled:opacity-50`, 모서리 반경 2px 이하. 기본 상태 / 호버 / 비활성 / 포커스(`:focus-visible`) 네 상태를 반드시 스타일한다. 터치 히트 영역은 390px 에서 최소 44×44px.
- **입력·선택**: `min-width: 0`, 포커스 시 2px amber 아웃라인. 라벨은 8~11px 대문자·letter-spacing 으로 붙인다.
- **데이터 표시**: 상승 `.up`(green) · 하락 `.down`(red) · 흐림 `.dim` · 강조 `.bright`; 값이 바뀌면 `.flash-green` / `.flash-red` 1초 애니메이션. 비율 막대는 `.bar-track` + `.bar-fill`(`--bar-p`).
- **히트맵 셀 (`.heatmap-cell`)**: 시가총액이 크기, 변화율이 색. 호버 시 `scale(1.03)`.
- **상태 표시**: 로딩은 shimmer 스켈레톤, 오류는 패널 안 문장으로(빈 화면 금지), 실시간 연결은 `.pulse-dot`.

## 접근성 (Accessibility)

- 본문 대비 **4.5:1 이상** — `--text-dim` 을 `#7f9080` 으로 올려 AA 를 맞췄다(2026-12-08 가독성 레이어). 순수 호박색·초록·빨강 위 글자는 검정(`text-black`)을 쓴다.
- 키보드 포커스: `:focus-visible { outline: 2px solid var(--amber); outline-offset: 2px }` — 마우스 클릭에는 표시하지 않는다.
- 링크·버튼·슬라이더는 390px 에서 **44×44px** 히트 영역, `touch-action: manipulation` 으로 더블탭 확대 지연 제거.
- `/welcome` 에는 본문 건너뛰기 링크(`#main`), `aria-label` 이 있는 내비게이션, 장식 문자 `aria-hidden` 을 둔다. 이미지에는 대체 텍스트를 붙이고, 정보를 색만으로 전달하지 않는다(상승/하락에 부호·숫자를 함께 표시).
- 모션: `prefers-reduced-motion` 이 켜지면 장식 애니메이션을 멈춘다(무한 티커·점멸). 감사 기준: 1920/390 넘침 0 · 콘솔 오류 0 · design-17 100.0 A+(2026-12-08).
