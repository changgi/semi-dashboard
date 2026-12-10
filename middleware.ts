import { NextResponse, type NextRequest } from "next/server";
import { OWNER_COOKIE, safeEqual } from "@/lib/owner-gate";

/**
 * 소유자 게이트 — 화면 경계
 *
 * 2026-12-09 에 개인 자산이 담긴 API 라우트 48개를 OWNER_TOKEN 으로 잠갔다.
 * 그 뒤로 키 없는 방문자는 대시보드를 받아도 모든 호출이 401 이라 첫 패널에서 예외로 죽었고,
 * 남는 화면은 오류 안내뿐이었다. API 는 그대로 두고, 화면만 공개 안내면으로 돌린다.
 *
 *  - OWNER_TOKEN 이 없으면 예전처럼 모두 통과(게이트 비활성)
 *  - sb3_owner 쿠키가 토큰과 같으면 통과
 *  - 그 밖의 페이지 요청은 /welcome 으로 rewrite (주소는 유지)
 *  - /api/* 는 건드리지 않는다 — 라우트가 자기 판정(401)을 그대로 돌려준다
 */

const PUBLIC_PAGE = /^\/welcome\/?$/;
const FILE_WITH_EXT = /\.[a-z0-9]+$/i;

function isPublic(pathname: string): boolean {
  if (pathname.startsWith("/api/") || pathname.startsWith("/_next/")) return true;
  if (pathname.startsWith("/fonts/")) return true;
  if (PUBLIC_PAGE.test(pathname)) return true;
  if (FILE_WITH_EXT.test(pathname)) return true; // og.png · manifest.json · robots.txt 등
  return false;
}

export function middleware(req: NextRequest) {
  const token = (process.env.OWNER_TOKEN || "").trim();
  if (!token) return NextResponse.next();

  const { pathname } = req.nextUrl;
  if (isPublic(pathname)) return NextResponse.next();

  const cookie = req.cookies.get(OWNER_COOKIE)?.value || "";
  if (cookie && safeEqual(cookie, token)) return NextResponse.next();

  const url = req.nextUrl.clone();
  url.pathname = "/welcome";
  url.search = "";
  return NextResponse.rewrite(url);
}

export const config = {
  // 정적 자산은 미들웨어를 거치지 않게 한다(빌드 산출물·이미지 최적화 경로).
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
