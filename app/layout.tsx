import type { Metadata, Viewport } from "next";
import "./globals.css";
import Script from "next/script";
import { GlobalErrorBoundary } from "@/components/GlobalErrorBoundary";

// hub-nav.js 가 document.currentScript 로 읽는 그룹 표식 (G4 개발·데이터 유틸)
const hubNavGroup: Record<string, string> = { "data-group": "g4" };

export const metadata: Metadata = {
  metadataBase: new URL("https://semi-dashboard.vercel.app"),
  title: "SEMI TERMINAL // Real-time Semiconductor Dashboard",
  description:
    "Real-time semiconductor sector dashboard. NVDA, TSM, AVGO, AMD, MU and more.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "송창기 · ARCHIVE",
    locale: "ko_KR",
    title: "SEMI TERMINAL // 실시간 반도체 대시보드",
    description:
      "NVDA·TSM·AVGO·AMD·MU 등 반도체 섹터의 실시간 시세·매크로·뉴스·신호를 한 화면에서.",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "SEMI TERMINAL — 실시간 반도체 대시보드",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "SEMI TERMINAL // 실시간 반도체 대시보드",
    description: "NVDA·TSM·AVGO·AMD·MU 실시간 시세·신호 한 화면",
    images: ["/og.png"],
  },
  icons: {
    icon: "data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>◢</text></svg>",
    apple: "/apple-touch-icon.png",
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Semi Terminal",
  },
  other: {
    "mobile-web-app-capable": "yes",
    "apple-mobile-web-app-capable": "yes",
    "apple-mobile-web-app-status-bar-style": "black-translucent",
  },
};

// 모바일 뷰포트 - 가로 스크롤 방지 + 차트 핀치 줌 허용
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  minimumScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: "#0a0a0a",
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko" data-theme="dark">
      <body>
        <GlobalErrorBoundary>
          {children}
        </GlobalErrorBoundary>
        {/* 제품군 공통 내비게이션 · hub-nav.js v1.0 (G4 개발·데이터 유틸) */}
        <Script
          id="hub-nav"
          src="https://changgi.archives.ai.kr/hub/hub-nav.js"
          {...hubNavGroup}
          strategy="afterInteractive"
        />
        {/* KO/EN 이중언어 — ?lang=en · 하단 KO|EN 스위치.
            하이드레이션(load) 뒤에 적용해 React 19 불일치 오류를 만들지 않는다.
            블록 치환은 끄고 텍스트 노드·속성만 바꾼다(React가 소유한 구조 보존). */}
        <script
          src="/i18n.js"
          defer
          data-theme="dark"
          data-blocks="off"
          data-when="load"
          data-delay="700"
        />
      </body>
    </html>
  );
}
