import { NextRequest, NextResponse } from "next/server";
import { OWNER_COOKIE, safeEqual } from "@/lib/owner-gate";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * 소유자 로그인 — 개인 자산 엔드포인트(/api/portfolio 등)를 화면에서 계속 쓰기 위한 1회 절차.
 *
 *  1) Vercel 환경변수에 OWNER_TOKEN=<긴 임의 문자열> 을 넣는다.
 *  2) 브라우저에서 https://<사이트>/api/owner-login 을 열어 그 값을 입력한다.
 *  3) HttpOnly 쿠키가 1년간 저장되고, 이후 화면의 조회·저장은 평소처럼 동작한다.
 *
 * 비밀값은 URL 에 싣지 않는다(폼 POST). 쿠키는 HttpOnly·Secure·SameSite=Lax 라
 * 페이지 스크립트가 읽지 못하고 다른 사이트에서 자동 전송되지 않는다.
 */

function page(title: string, body: string, status = 200): NextResponse {
  const html = `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${title}</title>
<style>
  :root { color-scheme: dark; }
  body { margin:0; min-height:100dvh; display:grid; place-items:center; background:#0b1020; color:#e2e8f0;
         font:16px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif; padding:24px; }
  main { width:100%; max-width:26rem; }
  h1 { font-size:1.25rem; margin:0 0 .5rem; }
  p { margin:.5rem 0; color:#94a3b8; }
  form { display:grid; gap:.75rem; margin-top:1.25rem; }
  input { min-height:48px; padding:.75rem .9rem; border-radius:.75rem; border:1px solid #334155;
          background:#111827; color:#e2e8f0; font-size:1rem; }
  button { min-height:48px; border:0; border-radius:.75rem; background:#4338ca; color:#fff;
           font-size:1rem; font-weight:600; cursor:pointer; }
  button:focus-visible, input:focus-visible { outline:3px solid #a5b4fc; outline-offset:2px; }
  code { background:#111827; padding:.1rem .35rem; border-radius:.35rem; }
</style></head>
<body><main>${body}</main></body></html>`;
  return new NextResponse(html, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow",
    },
  });
}

function form(message?: string): string {
  return `<h1>SEMI TERMINAL · 소유자 로그인</h1>
<p>개인 자산 화면(포트폴리오·매매일지·알림)은 소유자만 열 수 있습니다.</p>
${message ? `<p style="color:#fca5a5">${message}</p>` : ""}
<form method="post" action="/api/owner-login">
  <label for="key" style="font-size:.9rem;color:#cbd5e1">소유자 키 (OWNER_TOKEN)</label>
  <input id="key" name="key" type="password" autocomplete="current-password" required>
  <button type="submit">로그인</button>
</form>`;
}

export async function GET(): Promise<NextResponse> {
  const token = (process.env.OWNER_TOKEN || "").trim();
  if (!token) {
    return page(
      "소유자 로그인 · 설정 필요",
      `<h1>아직 잠금이 설정되지 않았습니다</h1>
<p>Vercel → Settings → Environment Variables 에 <code>OWNER_TOKEN</code> 을 추가하고 재배포하세요.
그 뒤 이 화면에서 그 값을 한 번 입력하면 됩니다. 자세한 절차는 <code>docs/SECURITY-RLS.md</code>.</p>`,
      503,
    );
  }
  return page("소유자 로그인", form());
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const token = (process.env.OWNER_TOKEN || "").trim();
  if (!token) return GET();

  let submitted = "";
  const contentType = req.headers.get("content-type") || "";
  if (contentType.includes("application/x-www-form-urlencoded") || contentType.includes("multipart/form-data")) {
    const formData = await req.formData();
    submitted = String(formData.get("key") || "");
  } else {
    const body = await req.json().catch(() => ({}));
    submitted = String((body as { key?: string }).key || "");
  }
  submitted = submitted.trim();

  if (!safeEqual(submitted, token)) {
    return page("소유자 로그인 실패", form("키가 맞지 않습니다."), 401);
  }

  const res = page(
    "소유자 로그인 완료",
    `<h1>로그인됐습니다</h1>
<p>이 브라우저는 1년간 개인 자산 화면을 쓸 수 있습니다. <a href="/" style="color:#a5b4fc">대시보드로 이동</a></p>`,
  );
  res.cookies.set(OWNER_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}

export async function DELETE(): Promise<NextResponse> {
  const res = NextResponse.json({ success: true, loggedOut: true });
  res.cookies.set(OWNER_COOKIE, "", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0 });
  return res;
}
