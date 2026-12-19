# 🔬 SEMI-TERMINAL

> **Real-time Semiconductor Sector Dashboard**
> Bloomberg-style terminal for tracking NVDA · TSM · AVGO · AMD · MU and 15+ semi stocks in real-time.

![Tech Stack](https://img.shields.io/badge/Next.js-15-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue)
![Supabase](https://img.shields.io/badge/Supabase-Seoul-green)
![Vercel](https://img.shields.io/badge/Vercel-Pro-black)

---

## ✨ 주요 기능

| 기능 | 기술 | 설명 |
|------|------|------|
| **실시간 시세** | Supabase Realtime + 15초 폴링 | 가격 변동 즉시 화면 반영 (flash 애니메이션) |
| **히트맵** | Custom React + CSS Grid | 시가총액 기반 크기 + 변화율 색상 |
| **과거 차트** | Recharts | 1H / 24H / 7D / 1M 전환 |
| **뉴스 피드** | Finnhub News API | 15분마다 자동 수집, 종목별 필터링 |
| **가격 알림** | Supabase + Vercel Cron | 가격 이상/이하, 변화율 도달 감지 |
| **하이브리드 소스** | Finnhub + Alpha Vantage | Rate limit 회피용 백업 |

> 아래 표는 초기 v1 기능입니다. 이후 확장된 패널(각 `app/api/*` 라우트 + `components/*Panel.tsx`)은
> AI 에이전트 비교·옵션/감마 프로파일·포트폴리오 진단·매크로 상관·백테스트·트레이드 저널·시뮬레이터·
> 데일리 브리핑·데이터 헬스 등이며, 상단 `DashboardSettings`에서 켜고 끕니다.

---

## 🏗️ 아키텍처

```
┌──────────────────────────────────────────────────┐
│  Browser (Next.js 15 App Router + React 19)     │
│  └─ Supabase Realtime WebSocket                 │
│  └─ SWR 15초 폴링 (백업)                          │
└──────────────┬───────────────────────────────────┘
               │
┌──────────────▼───────────────────────────────────┐
│  Vercel Edge                                     │
│  ├─ API Routes (/api/*)                          │
│  └─ Cron Jobs                                    │
│     ├─ fetch-prices (1분)                        │
│     ├─ fetch-news (15분)                         │
│     └─ check-alerts (5분)                        │
└──────────────┬───────────────────────────────────┘
               │
     ┌─────────┴──────────┐
     ▼                    ▼
┌──────────┐       ┌──────────────┐
│ Finnhub  │       │   Supabase   │
│  Quote   │       │  (ap-ne-2)   │
│  News    │       │   tickers    │
│          │       │   quotes     │
└──────────┘       │   price_hist │
                   │   news       │
┌──────────┐       │   alerts     │
│ Alpha V. │──────▶│              │
│  Daily   │       └──────────────┘
└──────────┘
```

---

## 🚀 빠른 시작

### 1. 저장소 준비

```bash
# Clone
git clone https://github.com/changgi/semi-dashboard.git
cd semi-dashboard

# Install
npm install
```

### 2. API 키 발급 (모두 무료)

| 서비스 | URL | 무료 한도 |
|--------|-----|-----------|
| Supabase | https://supabase.com | 500MB + Realtime |
| Finnhub | https://finnhub.io | 60 req/min |
| Alpha Vantage | https://www.alphavantage.co | 25 req/day |

### 3. 환경변수 설정

```bash
cp .env.example .env.local
# .env.local 편집
```

### 4. Supabase 스키마 생성

**옵션 A: Supabase CLI**
```bash
npm install -g supabase
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

**옵션 B: SQL Editor에서 수동 실행**
Supabase Dashboard → SQL Editor → 다음 순서로 실행:
1. `supabase/migrations/20260416000001_init.sql`
2. `supabase/migrations/20260416000002_seed.sql`
3. `supabase/migrations/20260416000003_news_alerts.sql`

### 5. 시드 실행 (선택)

Migration에 이미 포함되어 있지만, 추가로 종목을 넣고 싶으면:

```bash
# TypeScript 버전
npm run seed

# 또는 Python 버전
pip install supabase python-dotenv
python scripts/seed.py
```

### 6. 로컬 실행

```bash
npm run dev
# http://localhost:3000 열기
```

### 7. 초기 데이터 수집

처음 실행 시 quotes 테이블이 비어있음. 수동 트리거:

```bash
# 개발 환경
curl http://localhost:3000/api/cron/fetch-prices

# 또는 브라우저에서
# http://localhost:3000/api/cron/fetch-prices
```

---

## ☁️ Vercel 배포

### 원클릭 배포

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/YOUR/semi-dashboard)

### 수동 배포

```bash
npm install -g vercel
vercel login
vercel link
vercel --prod
```

**Vercel Dashboard에서 환경변수 설정**:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `FINNHUB_API_KEY`
- `ALPHA_VANTAGE_API_KEY` (선택)
- `CRON_SECRET` (랜덤 문자열, 아래 명령으로 생성)

```bash
openssl rand -base64 32
```

### GitHub Actions

워크플로는 세 개이고 역할이 겹치지 않습니다.

| 파일 | 언제 | 하는 일 |
|---|---|---|
| `deploy-prebuilt.yml` | push (main) | GitHub 러너에서 `vercel build` → `vercel deploy --prebuilt` (**현재 실제 배포 경로**, Vercel 빌드 머신 미사용, 배포 후 200 확인) |
| `deploy.yml` | (수동 비활성) | 원래 lint·type-check + Vercel 배포를 겸했으나, 배포는 `deploy-prebuilt.yml`로 일원화해 GitHub에서 **disabled** 상태입니다. 안의 `lint-typecheck` 잡은 로컬 검사와 같은 명령입니다 |
| `migrate.yml` | (수동 비활성, 2026-12-11) | `supabase db push` — `SUPABASE_ACCESS_TOKEN`·`SUPABASE_DB_PASSWORD` 가 없어 모든 실행이 preflight에서 실패했고, DB는 SQL Editor로 관리해 왔으므로 GitHub에서 **disabled** 로 두었습니다. 마이그레이션을 CLI로 옮길 때 두 시크릿을 넣고 `gh workflow enable migrate.yml -R changgi/semi-dashboard` 로 되살립니다 |

리포지토리 Secrets: `VERCEL_TOKEN`(이 프로젝트만 범위 지정), `SUPABASE_ACCESS_TOKEN`, `SUPABASE_PROJECT_REF`, `SUPABASE_DB_PASSWORD`.
`VERCEL_ORG_ID`·`VERCEL_PROJECT_ID`는 비밀이 아니라 `deploy-prebuilt.yml` 안에 상수로 들어 있습니다.

Vercel 프로젝트의 **Settings → Build and Deployment → Ignored Build Step** 을 "Don't build anything"(exit 0)으로 두면
Git push 때 Vercel이 중복 빌드하지 않고 위 워크플로의 prebuilt 산출물만 배포됩니다.

---

## 📂 프로젝트 구조

```
semi-dashboard/
├── app/
│   ├── api/
│   │   ├── quotes/route.ts        # 실시간 시세 조회
│   │   ├── history/route.ts       # 과거 차트
│   │   ├── news/route.ts          # 뉴스 목록
│   │   ├── alerts/route.ts        # 알림 CRUD
│   │   └── cron/
│   │       ├── fetch-prices/      # 1분 가격 수집
│   │       ├── fetch-news/        # 15분 뉴스 수집
│   │       └── check-alerts/      # 5분 알림 체크
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx                   # 메인 대시보드
├── components/
│   ├── TopBar.tsx
│   ├── LiveTicker.tsx
│   ├── Heatmap.tsx
│   ├── ChangeRanking.tsx
│   ├── SegmentStats.tsx
│   ├── PriceChart.tsx
│   ├── NewsFeed.tsx
│   ├── StockDrawer.tsx
│   └── AlertModal.tsx
├── lib/
│   ├── supabase.ts                # 브라우저/서버/어드민 클라이언트
│   ├── finnhub.ts                 # Finnhub API 래퍼
│   ├── alphavantage.ts            # Alpha Vantage 래퍼
│   ├── format.ts                  # 포맷터
│   └── types.ts                   # TypeScript 타입
├── supabase/migrations/           # DB 스키마
├── scripts/
│   ├── seed.ts                    # TS 시드
│   └── seed.py                    # Python 시드
├── .github/workflows/
│   ├── deploy.yml                 # lint · type-check (+ 레거시 배포 잡)
│   ├── deploy-prebuilt.yml        # GitHub 빌드 → Vercel prebuilt 배포 (실배포)
│   └── migrate.yml                # DB 마이그레이션
├── .env.example
├── package.json
├── tailwind.config.ts
├── tsconfig.json
├── next.config.ts
└── vercel.json                    # Cron 설정
```

---

## 🎨 디자인 시스템

**컬러 팔레트** (Bloomberg Terminal 오마주):
- `--amber` `#ffb000` - 브랜드 포인트
- `--green` `#00ff88` - 상승 / 긍정
- `--red` `#ff3860` - 하락 / 경고
- `--cyan` `#00d4ff` - 정보 / 액센트

**폰트**:
- JetBrains Mono — 기본 UI (숫자 등폭)
- Fraunces — 헤드라인 세리프
- Noto Sans KR — 한글

**활자 규칙** (2026-12-08 가독성 레이어):
- 한국어 산문(`p`·`li`·`dd`·표 설명 셀 `.kr`)은 **15px/1.55** 바닥선 — 1920px에서도 읽히게
- 라틴 라벨·배지·숫자는 8~11px 미세 활자로 밀도 유지 (터미널 룩)
- H1 ≫ H2(19px) > H3(16px) > 본문(15px) 위계
- 390px: 버튼·링크·슬라이더 **44×44** 히트 영역, 슬라이더는 `background-clip:content-box`로 트랙만 얇게

**감사**: design-17 **100.0 A+** (①20 ②15 ③15 ④15 ⑤15 ⑥10 ⑦10) · 1920/390 넘침 0 · 콘솔 오류 0 · 터치 429/429

---

## 🔧 개발 팁

### 검사 명령

```bash
npm run lint        # eslint . (ESLint 9 flat config: eslint.config.mjs)
npm run type-check  # tsc --noEmit
npm run build       # next build
npm test            # 보안 회귀 시험 24개 (owner gate · 라우트 가드 · secure random) — tsx --test tests/*.test.ts
```

### 게이트 (자기시험 · 문서 수치)

```bash
python3 scripts/gate_selftest.py            # 게이트 자기시험 — 결함을 넣어 실제로 멈추는지(4케이스)
python3 scripts/verify_doc_sync.py --gate   # 문서–코드 수치 동기화 — 지난 값이 현재 주장으로 남으면 실패
```

`next lint`는 Next 16에서 제거되므로 ESLint CLI를 직접 씁니다. 한글 카피의 따옴표 표기는
`react/no-unescaped-entities`를 꺼서 허용하고, `<a href="/">` 같은 실제 문제만 오류로 남깁니다.

### 수동 데이터 수집

```bash
# 가격 수집
curl -H "Authorization: Bearer $CRON_SECRET" \
     https://your-domain.vercel.app/api/cron/fetch-prices

# 뉴스 수집
curl -H "Authorization: Bearer $CRON_SECRET" \
     https://your-domain.vercel.app/api/cron/fetch-news

# 알림 체크
curl -H "Authorization: Bearer $CRON_SECRET" \
     https://your-domain.vercel.app/api/cron/check-alerts
```

### 로그 확인

```sql
-- Supabase SQL Editor
select * from fetch_log
order by fetched_at desc
limit 20;
```

### Realtime 테스트

```sql
-- quotes 수동 업데이트 → 브라우저 자동 반영 확인
update quotes set price = price * 1.01 where symbol = 'NVDA';
```

---

## ⚠️ 제한사항

- Finnhub Free tier는 미국 주식만 지원 (대만 상장 2330.TW 등은 불가)
- Vercel Hobby plan은 cron 하루 2회 제한 → Pro 필요
- Supabase Free는 7일 비활성 시 일시정지 → Pro 권장 ($25/월)
- 실제 거래 대금/포지션은 Finnhub Free tier에 미포함

---

## 📜 면책

본 프로젝트는 **정보 제공 목적**이며 투자 권유가 아닙니다.
데이터의 정확성이나 실시간성은 보장되지 않습니다.

---

## 📄 License

MIT © 2026 Kyle
