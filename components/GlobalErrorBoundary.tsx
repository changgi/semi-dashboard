"use client";

import { Component, ReactNode } from "react";

// ═══════════════════════════════════════════════════════════
// Global App Error Boundary
// 전체 페이지가 크래시해도 복구 가능한 UI 제공
// 2026-12-11: 이모지·글로우를 걷어내고 헤어라인 한 장으로 다시 짰다.
//   본문 16px / 보조 #8f9a90 (배경 대비 6.7:1) — 이전 #6b7a6c 는 4.1:1 이었다.
// ═══════════════════════════════════════════════════════════

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: string;
}

const FONT_KR = '"Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, monospace';

export class GlobalErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: "" };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: { componentStack: string }) {
    console.error("[Global Error]", error, errorInfo);
    this.setState({
      errorInfo: errorInfo.componentStack?.split("\n").slice(0, 5).join("\n") || "",
    });
  }

  retry = () => {
    this.setState({ hasError: false, error: null, errorInfo: "" });
  };

  hardReload = () => {
    if (typeof window !== "undefined") {
      try {
        const keys = Object.keys(localStorage).filter((k) => k.startsWith("semi_cache_"));
        for (const k of keys) localStorage.removeItem(k);
      } catch {
        // 무시
      }
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: "100vh",
            background: "#0a0e0a",
            color: "#c8d4c9",
            fontFamily: FONT_KR,
            padding: "24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 620,
              border: "1px solid #223026",
              borderTopColor: "#ffb000",
              borderTopWidth: 2,
              padding: "32px 28px 28px",
              background: "#0f1411",
            }}
          >
            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: 11,
                letterSpacing: "0.18em",
                color: "#8f9a90",
                marginBottom: 14,
              }}
            >
              SEMI TERMINAL / ERROR
            </div>
            <h1
              style={{
                margin: "0 0 12px",
                fontSize: 26,
                lineHeight: 1.35,
                fontWeight: 700,
                color: "#e9efe9",
                letterSpacing: "-0.01em",
              }}
            >
              화면을 그리는 중 문제가 생겼습니다
            </h1>
            <p style={{ margin: 0, fontSize: 16, lineHeight: 1.75, color: "#c8d4c9" }}>
              데이터 요청이 잠시 실패하면 패널 하나가 예외를 던져 화면 전체가 멈출 수 있습니다. 아래
              다시 시도를 누르면 캐시를 비우고 화면을 다시 그립니다.
            </p>

            {this.state.error && (
              <details style={{ marginTop: 22 }}>
                <summary
                  style={{
                    cursor: "pointer",
                    fontSize: 14,
                    color: "#8f9a90",
                    fontFamily: FONT_MONO,
                    letterSpacing: "0.06em",
                  }}
                >
                  기술적 세부사항
                </summary>
                <pre
                  style={{
                    marginTop: 10,
                    padding: 14,
                    background: "#0a0e0a",
                    border: "1px solid #223026",
                    fontSize: 12,
                    lineHeight: 1.6,
                    color: "#c8d4c9",
                    overflow: "auto",
                    maxHeight: 220,
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-all",
                    fontFamily: FONT_MONO,
                  }}
                >
                  {this.state.error.message}
                  {this.state.errorInfo && "\n\n" + this.state.errorInfo}
                </pre>
              </details>
            )}

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 26 }}>
              <button
                onClick={this.retry}
                style={{
                  minHeight: 44,
                  padding: "0 20px",
                  border: "1px solid #ffb000",
                  background: "#ffb000",
                  color: "#14100a",
                  cursor: "pointer",
                  fontSize: 15,
                  fontFamily: FONT_KR,
                  fontWeight: 700,
                }}
              >
                다시 시도
              </button>
              <button
                onClick={this.hardReload}
                style={{
                  minHeight: 44,
                  padding: "0 20px",
                  border: "1px solid #35473a",
                  background: "transparent",
                  color: "#e9efe9",
                  cursor: "pointer",
                  fontSize: 15,
                  fontFamily: FONT_KR,
                }}
              >
                캐시 지우고 새로고침
              </button>
              <a
                href="https://changgi.archives.ai.kr/hub/"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  minHeight: 44,
                  padding: "0 20px",
                  border: "1px solid #223026",
                  background: "transparent",
                  color: "#8f9a90",
                  textDecoration: "none",
                  fontSize: 15,
                  fontFamily: FONT_KR,
                }}
              >
                포트폴리오 허브
              </a>
            </div>

            <div
              style={{
                marginTop: 26,
                paddingTop: 16,
                borderTop: "1px solid #223026",
                fontSize: 14,
                lineHeight: 1.7,
                color: "#8f9a90",
              }}
            >
              브라우저에서 Ctrl+Shift+R(강력 새로고침)을 눌러도 같은 결과를 얻습니다. 30초~1분 뒤
              저절로 회복되는 경우가 대부분입니다.
            </div>
          </div>
        </div>
      );
    }

    return <>{this.props.children}</>;
  }
}
