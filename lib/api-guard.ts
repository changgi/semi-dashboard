import { NextResponse } from "next/server";
import { evaluateGate, type GateDecision } from "./owner-gate";

/** NextRequest·일반 Request 모두 받는다 (헤더·URL·메서드만 쓴다) */
type RequestLike = { method: string; url: string; headers: Headers };

/**
 * 개인 자산 데이터·상태 변경 라우트의 호출자 확인.
 *
 *   const denied = denyUnlessOwner(req);
 *   if (denied) return denied;
 *
 * 통과하면 null 을 돌려주므로 라우트 본문은 그대로 진행한다.
 */
export function denyUnlessOwner(req: RequestLike): NextResponse | null {
  const headers: Record<string, string> = {};
  req.headers.forEach((value, key) => {
    headers[key.toLowerCase()] = value;
  });

  let decision: GateDecision;
  try {
    decision = evaluateGate({
      method: req.method,
      url: req.url,
      headers,
      ownerToken: process.env.OWNER_TOKEN,
      cronSecret: process.env.CRON_SECRET,
    });
  } catch {
    // 판정 자체가 깨지면 막는 쪽으로 실패한다(개인 데이터 엔드포인트)
    decision = { allow: false, reason: "no-signal" };
  }

  if (decision.allow) return null;

  const tokenMode = Boolean((process.env.OWNER_TOKEN || "").trim());
  const hint = tokenMode
    ? "브라우저에서 /api/owner-login 을 열어 소유자 키로 한 번 로그인하면 화면이 정상 동작합니다."
    : "이 엔드포인트는 사이트 화면(같은 출처)에서만 열립니다. 외부 클라이언트에서 쓰려면 OWNER_TOKEN 을 설정하고 x-owner-token 헤더를 보내세요.";

  return NextResponse.json(
    {
      success: false,
      error: "unauthorized",
      reason: decision.reason,
      hint,
      docs: "docs/SECURITY-RLS.md",
    },
    {
      status: 401,
      headers: {
        "cache-control": "no-store",
        "x-owner-gate": decision.reason,
        "www-authenticate": 'Bearer realm="semi-terminal"',
      },
    },
  );
}

/**
 * 크론·배치 엔드포인트용: CRON_SECRET(브라우저 불가) 또는 소유자(화면에서 수동 실행) 허용.
 *  - Vercel Cron 은 CRON_SECRET 이 있으면 Authorization: Bearer <CRON_SECRET> 을 자동으로 붙인다.
 *  - CRON_SECRET 이 없는 환경에서는 예전처럼 열어 두되 응답 헤더로 경고한다.
 */
export function denyUnlessCronOrOwner(req: RequestLike): NextResponse | null {
  const secret = (process.env.CRON_SECRET || "").trim();
  if (!secret) {
    // 비밀값이 없으면 잠글 수단이 없다 — Vercel Cron 표식은 허용하되(다른 크론 라우트와 같은 규칙)
    // 화면에서의 수동 실행은 소유자 게이트로 확인한다.
    if ((req.headers.get("x-vercel-cron") || "") === "1") return null;
    return denyUnlessOwner(req);
  }

  const auth = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  const key = new URL(req.url).searchParams.get("key") || "";
  if ((auth && auth === secret) || (key && key === secret)) return null;

  const owner = denyUnlessOwner(req);
  if (!owner) return null;

  return NextResponse.json(
    { success: false, error: "unauthorized", reason: "cron-secret-required", hint: "Vercel Cron 은 자동으로 Bearer 토큰을 보냅니다. 수동 실행은 ?key=<CRON_SECRET>." },
    { status: 401, headers: { "cache-control": "no-store" } },
  );
}
