import type { Metadata } from "next";
import styles from "./welcome.module.css";

/**
 * 공개 안내면 — 소유자 게이트 앞의 정적 페이지.
 *
 * 왜 필요한가: 2026-12-09 이후 개인 자산 라우트가 OWNER_TOKEN 으로 잠겼다.
 * 잠기기 전에는 방문자도 대시보드가 그려졌지만, 지금은 데이터 호출이 모두 401 이라
 * 패널이 예외로 죽고 오류 화면만 남았다(2026-12-11 실측 47.0 F · 콘솔 오류 42건).
 * 그래서 방문자에게는 제품을 설명하는 정적 페이지를 보여 주고, 소유자만 대시보드로 보낸다.
 *
 * 이 페이지는 데이터를 한 번도 호출하지 않는다(콘솔 오류 0). 서체·이미지는 자체 호스팅이고
 * 영문판은 public/i18n.js 의 DICT_EXTRA 항목으로 바뀐다(요소마다 문장 하나 = 키 하나).
 */

export const metadata: Metadata = {
  title: "SEMI TERMINAL — 반도체 섹터 개인 리서치 터미널",
  description:
    "NVDA·TSM·AVGO·AMD·MU를 포함한 반도체 57종목의 시세·옵션·매크로·뉴스·에이전트 판단을 한 화면에 모은 개인용 터미널. 보유 종목과 매매 일지가 함께 있어 화면은 소유자에게만 열립니다.",
  alternates: { canonical: "/" },
};

export default function WelcomePage() {
  return (
    <div className={styles.page}>
      <a className={styles.skip} href="#main">
        본문으로 건너뛰기
      </a>

      <header className={styles.masthead}>
        <div className={styles.wrap}>
          <div className={styles.mastheadInner}>
            <a className={styles.wordmark} href="/welcome" aria-label="SEMI TERMINAL 홈">
              <span className={styles.wordmarkMark} aria-hidden="true">
                ◢
              </span>
              <span className={styles.wordmarkName}>SEMI TERMINAL</span>
            </a>
            <nav className={styles.mastheadNav} aria-label="주요 링크">
              <a href="https://changgi.archives.ai.kr/hub/">포트폴리오</a>
              <a href="https://changgi.archives.ai.kr/architecture.html">아키텍처</a>
              <a href="https://github.com/changgi/semi-dashboard">GitHub</a>
            </nav>
          </div>
        </div>
      </header>

      <main id="main">
        <section className={styles.hero}>
          <div className={styles.wrap}>
            <div className={styles.heroGrid}>
              <div>
                <p className={styles.eyebrow}>개인 리서치 터미널 · 2026</p>
                <h1 className={styles.h1}>
                  <span className={styles.h1line}>반도체 57종목,</span>
                  <span className={styles.h1lineAccent}>한 화면에서.</span>
                </h1>
                <p className={styles.lead}>
                  NVDA·TSM·AVGO·AMD·MU를 포함한 반도체 57종목의 시세와 옵션, 매크로 지표, 뉴스,
                  에이전트 판단을 한 화면에 모은 개인용 터미널입니다. 보유 종목과 매매 일지가 함께
                  있으므로 화면은 소유자에게만 열립니다.
                </p>
                <div className={styles.actions}>
                  <a className={styles.primary} href="/api/owner-login">
                    소유자로 열기
                  </a>
                  <a className={styles.secondary} href="https://changgi.archives.ai.kr/hub/">
                    제품군 전체 보기
                  </a>
                </div>
                <p className={styles.note}>
                  소유자 키를 한 번 넣으면 이 브라우저에 쿠키로 남습니다. 키가 없으면 화면은 이
                  안내면으로 돌아옵니다.
                </p>
              </div>

              <dl className={styles.figures}>
                <div className={styles.figure}>
                  <dt>종목</dt>
                  <dd>
                    57 <small>미국 22 · 한국 12</small>
                  </dd>
                </div>
                <div className={styles.figure}>
                  <dt>패널</dt>
                  <dd>
                    116 <small>시세 · 옵션 · 매크로</small>
                  </dd>
                </div>
                <div className={styles.figure}>
                  <dt>API 라우트</dt>
                  <dd>
                    118 <small>55개 소유자 게이트</small>
                  </dd>
                </div>
                <div className={styles.figure}>
                  <dt>스케줄</dt>
                  <dd>
                    22 <small>Vercel 크론</small>
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.wrap}>
            <div className={styles.sectionHead}>
              <span className={styles.sectionNo}>01</span>
              <h2 className={styles.h2}>화면에 있는 것</h2>
            </div>
            <p className={styles.sectionLead}>
              아침에 한 번 열어 오늘의 판단을 끝내는 것을 목표로 짰습니다. 지표를 나열하는 대신
              오늘 할 일과 하지 말아야 할 일을 먼저 보여 줍니다.
            </p>

            <div className={styles.cards}>
              <article className={styles.card}>
                <span className={styles.cardNo}>A · 시세</span>
                <h3 className={styles.h3}>시가총액 히트맵과 등락 순위</h3>
                <p>
                  15초 폴링과 Supabase Realtime으로 가격을 받아 히트맵, 등락 순위, 거래량 이상
                  종목을 한 판에 그립니다. 한국·대만·일본·네덜란드 종목까지 같은 격자에 놓입니다.
                </p>
              </article>
              <article className={styles.card}>
                <span className={styles.cardNo}>B · 옵션</span>
                <h3 className={styles.h3}>감마 프로파일과 옵션 스캐너</h3>
                <p>
                  딜러 감마 노출과 25델타 풋 스큐, 만기별 미결제약정을 읽어 변동성이 커지는 날과
                  조용한 날을 가릅니다. 옵션 체인은 5분 주기로 갱신됩니다.
                </p>
              </article>
              <article className={styles.card}>
                <span className={styles.cardNo}>C · 매크로</span>
                <h3 className={styles.h3}>금리·환율·유가 상관</h3>
                <p>
                  10년물 금리, VIX, 원·달러, 유가, 달러 인덱스를 반도체 주가와 나란히 놓고
                  상관계수와 시장 국면을 계산합니다.
                </p>
              </article>
              <article className={styles.card}>
                <span className={styles.cardNo}>D · 판단</span>
                <h3 className={styles.h3}>에이전트 종합과 매매 일지</h3>
                <p>
                  여러 분석 에이전트의 판단을 모아 점수와 합의율로 보여 주고, 실제 매매는 일지에
                  남겨 다음 판단의 근거로 씁니다. 보유 종목은 소유자만 조회합니다.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.wrap}>
            <div className={styles.sectionHead}>
              <span className={styles.sectionNo}>02</span>
              <h2 className={styles.h2}>여는 방법</h2>
            </div>
            <ol className={styles.steps}>
              <li>
                <span className={styles.stepNo}>STEP 1</span>
                <div>
                  <b>소유자 로그인 주소를 엽니다</b>
                  <p className={styles.stepText}>키를 넣는 화면은 이 주소 하나뿐입니다.</p>
                  <code className={styles.stepCode}>/api/owner-login</code>
                </div>
              </li>
              <li>
                <span className={styles.stepNo}>STEP 2</span>
                <div>
                  <b>소유자 키를 넣습니다</b>
                  <p className={styles.stepText}>
                    키는 Vercel 환경변수와 같은 값이며 창기님만 가지고 있습니다. 넣으면 이 브라우저에
                    쿠키로 남습니다.
                  </p>
                  <code className={styles.stepCode}>OWNER_TOKEN</code>
                </div>
              </li>
              <li>
                <span className={styles.stepNo}>STEP 3</span>
                <div>
                  <b>대시보드가 열립니다</b>
                  <p className={styles.stepText}>
                    쿠키가 있는 브라우저는 대시보드를 바로 보고, 쿠키를 지우면 이 안내면으로
                    돌아옵니다.
                  </p>
                  <code className={styles.stepCode}>sb3_owner</code>
                </div>
              </li>
            </ol>
            <p className={styles.sectionLeadAfter}>
              키가 없는 방문자에게는 데이터가 한 건도 전송되지 않습니다. 시세와 보유 종목, 일지가
              담긴 라우트 55개가 모두 같은 게이트를 지나기 때문입니다.
            </p>
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.wrap}>
            <div className={styles.sectionHead}>
              <span className={styles.sectionNo}>03</span>
              <h2 className={styles.h2}>만든 방식</h2>
            </div>
            <table className={styles.specs}>
              <tbody>
                <tr>
                  <th scope="row">화면</th>
                  <td>Next.js 15 App Router, React 19, Tailwind. 패널 116개를 설정에서 켜고 끕니다.</td>
                </tr>
                <tr>
                  <th scope="row">데이터</th>
                  <td>Supabase 서울 리전. 시세·뉴스·일지·알림 테이블은 RLS를 켜 두고 쓰기는 서버 라우트로만 합니다.</td>
                </tr>
                <tr>
                  <th scope="row">수집</th>
                  <td>Finnhub, Yahoo Finance, Alpha Vantage를 섞어 쓰고 Vercel 크론 22개가 1분에서 1일 주기로 갱신합니다.</td>
                </tr>
                <tr>
                  <th scope="row">경계</th>
                  <td>개인 자산·포트폴리오 파생 라우트 55개는 소유자 토큰과 같은 출처 판정을 함께 봅니다. 외부 클라이언트는 401로 막힙니다.</td>
                </tr>
                <tr>
                  <th scope="row">활자</th>
                  <td>JetBrains Mono와 Fraunces를 저장소에서 직접 서빙합니다. 외부 폰트와 CDN 요청은 0건입니다.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.wrap}>
          <div className={styles.footerGrid}>
            <div>
              <h2>문서 · 링크</h2>
              <ul className={styles.footerList}>
                <li>
                  <a href="https://changgi.archives.ai.kr/hub/">포트폴리오 허브</a>
                </li>
                <li>
                  <a href="https://changgi.archives.ai.kr/architecture.html">아키텍처 문서</a>
                </li>
                <li>
                  <a href="https://github.com/changgi/semi-dashboard">GitHub 저장소</a>
                </li>
                <li>
                  <a href="https://github.com/changgi/semi-dashboard#readme">README</a>
                </li>
              </ul>
            </div>
            <div>
              <h2>출처</h2>
              <p className={styles.footerNote}>
                시세 Finnhub · Yahoo Finance · Alpha Vantage
                <br />
                저장 Supabase 서울
                <br />
                호스팅 Vercel · 크론 22개
              </p>
            </div>
            <div>
              <h2>안내</h2>
              <p className={styles.footerNote}>
                개인 리서치용 화면이며 투자 권유가 아닙니다. 표시되는 수치는 지연과 오류를 포함할
                수 있으니 주문 전에 증권사 화면에서 다시 확인하세요.
              </p>
            </div>
          </div>
          <div className={styles.colophon}>
            <span>© 2026 송창기 · SEMI TERMINAL</span>
            <span>NOT FINANCIAL ADVICE</span>
            <span>v8.13 · 2026-12-12 갱신</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
