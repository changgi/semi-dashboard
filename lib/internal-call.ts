/**
 * 서버 내부 호출용 fetch 옵션.
 *
 * 이 앱은 크론·브리핑 라우트가 같은 배포의 /api/* 를 서버에서 다시 부른다
 * (예: daily-snapshot → portfolio-diagnosis). 그 호출에는 브라우저의
 * Sec-Fetch-Site·Origin 이 없어서 소유자 게이트가 401 로 막는다.
 * 그래서 내부 호출임을 증명하는 헤더를 붙인다.
 *
 *  - CRON_SECRET 이 있으면 x-internal-key 로 그것을 보낸다(위조 불가).
 *  - 없으면 같은 출처 Referer 를 붙인다(게이트의 referer-match 규칙).
 */

export function internalFetch(origin: string, init: RequestInit = {}): RequestInit {
  const key = (process.env.CRON_SECRET || "").trim();
  const headers: Record<string, string> = { ...(init.headers as Record<string, string> | undefined) };
  if (key) headers["x-internal-key"] = key;
  else headers["referer"] = `${origin}/api/internal`;
  return { ...init, headers };
}

/** 요청 URL 에서 같은 출처(origin)만 뽑는다 */
export function originOf(requestUrl: string): string {
  try {
    return new URL(requestUrl).origin;
  } catch {
    return "";
  }
}
