/**
 * 소유자 게이트 — 개인 자산 데이터·상태 변경 엔드포인트의 접근 판정
 *
 * 왜 필요한가
 *  - 이 앱의 /api/* 는 대부분 createAdmin()(service_role 키)으로 DB를 직접 읽고 쓴다.
 *    service_role 은 RLS 를 우회하므로, 라우트에 호출자 확인이 없으면
 *    주소만 아는 사람이 창기님의 보유종목·매매일지·가격알림을 읽고 고칠 수 있다.
 *    (2026-12-08 실측: GET /api/portfolio 가 로그인 없이 200 으로 보유 4종목을 반환)
 *
 * 판정 규칙 (위에서부터 먼저 맞는 것)
 *  1) 내부 호출 키     x-internal-key == CRON_SECRET        → 서버 간 호출(크론 연쇄)
 *  2) 소유자 토큰(설정 시) x-owner-token / Bearer / 쿠키       → 통과, 없으면 즉시 거부(401)
 *  3) 같은 출처 증명   sec-fetch-site: same-origin|none, Origin/Referer 호스트 일치
 *  4) 신호 없음       GET·HEAD 이고 브라우저 UA → 통과 (구형 브라우저·SSR 대비)
 *  5) 그 외           거부
 *
 * 3~5 는 "지금 화면을 쓰는 사람"을 막지 않으면서 curl·스크레이퍼 같은 기본 수집을 막는
 * 완충 장치다. 실제 경계는 2) OWNER_TOKEN 이며, 설정 방법은 docs/SECURITY-RLS.md 참고.
 *
 * 이 파일은 Next.js 런타임에 의존하지 않는 순수 함수만 둔다(단위 시험 대상).
 */

export const OWNER_COOKIE = "sb3_owner";
export const OWNER_HEADER = "x-owner-token";
export const INTERNAL_HEADER = "x-internal-key";

export type GateInput = {
  /** HTTP 메서드 (GET/POST/...) */
  method: string;
  /** 요청 절대 URL — 같은 출처 판정에 호스트만 쓴다 */
  url: string;
  /** 헤더 이름은 모두 소문자로 정규화해서 넘긴다 */
  headers: Record<string, string | null | undefined>;
  /** process.env.OWNER_TOKEN */
  ownerToken?: string | null;
  /** process.env.CRON_SECRET */
  cronSecret?: string | null;
};

export type GateDecision = {
  allow: boolean;
  /** 판정 근거 — 401 본문·로그·시험에서 그대로 쓰인다 */
  reason:
    | "internal-key"
    | "owner-token-header"
    | "owner-token-bearer"
    | "owner-cookie"
    | "token-required"
    | "same-origin"
    | "direct-navigation"
    | "origin-match"
    | "referer-match"
    | "no-signal-browser-read"
    | "cross-site"
    | "origin-mismatch"
    | "referer-mismatch"
    | "no-signal"
    | "bad-method";
};

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const BROWSER_UA = /(Mozilla\/|Chrome\/|Chromium\/|Safari\/|Firefox\/|Edg\/|CriOS\/|FxiOS\/|OPR\/)/i;
const OWN_COOKIE_MAX = 512;

/** 길이를 흘리지 않는 비교 — 짧은 비밀값 비교에 쓴다 */
export function safeEqual(a: string, b: string): boolean {
  if (typeof a !== "string" || typeof b !== "string") return false;
  if (a.length === 0 || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function hostOf(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    return new URL(value).host.toLowerCase();
  } catch {
    return null;
  }
}

function requireHost(url: string): string | null {
  return hostOf(url);
}

function readCookie(cookieHeader: string | null | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key !== name) continue;
    const raw = part.slice(idx + 1).trim();
    if (raw.length === 0 || raw.length > OWN_COOKIE_MAX) return null;
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }
  return null;
}

function bearer(headers: GateInput["headers"]): string | null {
  const raw = headers["authorization"];
  if (!raw) return null;
  const m = /^bearer\s+(.+)$/i.exec(raw.trim());
  return m ? m[1].trim() : null;
}

/** 개인 데이터·상태 변경을 다루는 엔드포인트인지 (미들웨어 없이 라우트에서 부른다) */
export function evaluateGate(input: GateInput): GateDecision {
  const method = (input.method || "GET").toUpperCase();
  const headers = input.headers || {};
  const ownHost = requireHost(input.url);
  const ownerToken = (input.ownerToken || "").trim();
  const cronSecret = (input.cronSecret || "").trim();

  if (!SAFE_METHODS.has(method) && method !== "POST" && method !== "PUT" && method !== "PATCH" && method !== "DELETE") {
    return { allow: false, reason: "bad-method" };
  }

  // 1) 서버 간 호출 — 크론 연쇄가 서로를 부를 때
  const internal = (headers[INTERNAL_HEADER] || "").trim();
  if (cronSecret && internal && safeEqual(internal, cronSecret)) {
    return { allow: true, reason: "internal-key" };
  }

  // 2) 소유자 토큰이 설정돼 있으면 그것이 유일한 경계다
  if (ownerToken) {
    const headerToken = (headers[OWNER_HEADER] || "").trim();
    if (headerToken && safeEqual(headerToken, ownerToken)) {
      return { allow: true, reason: "owner-token-header" };
    }
    const bearerToken = bearer(headers) || "";
    if (bearerToken && safeEqual(bearerToken, ownerToken)) {
      return { allow: true, reason: "owner-token-bearer" };
    }
    const cookieToken = readCookie(headers["cookie"], OWNER_COOKIE) || "";
    if (cookieToken && safeEqual(cookieToken, ownerToken)) {
      return { allow: true, reason: "owner-cookie" };
    }
    return { allow: false, reason: "token-required" };
  }

  // 3) 같은 출처 증명
  const site = (headers["sec-fetch-site"] || "").toLowerCase();
  if (site === "same-origin") return { allow: true, reason: "same-origin" };
  if (site === "none") return { allow: true, reason: "direct-navigation" };
  if (site === "cross-site" || site === "same-site") return { allow: false, reason: "cross-site" };

  const originHost = hostOf(headers["origin"]);
  if (originHost) {
    return originHost === ownHost ? { allow: true, reason: "origin-match" } : { allow: false, reason: "origin-mismatch" };
  }

  const refererHost = hostOf(headers["referer"]);
  if (refererHost) {
    return refererHost === ownHost ? { allow: true, reason: "referer-match" } : { allow: false, reason: "referer-mismatch" };
  }

  // 4) 아무 신호도 없는 읽기 — 구형 브라우저·SSR·북마크 대비
  if (SAFE_METHODS.has(method) && BROWSER_UA.test(headers["user-agent"] || "")) {
    return { allow: true, reason: "no-signal-browser-read" };
  }

  // 5) curl·스크레이퍼·스크립트
  return { allow: false, reason: "no-signal" };
}
