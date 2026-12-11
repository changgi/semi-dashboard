import type { MetadataRoute } from "next";

const BASE = "https://semi-dashboard.vercel.app";

/**
 * 색인에 올릴 면은 공개 안내면 하나뿐이다.
 * /report · /stock/[symbol] 은 소유자 게이트 뒤라 방문자에게는 같은 안내면이 보이므로,
 * 색인 대상에서 빼 중복 페이지를 만들지 않는다. (2026-12-11)
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: BASE + "/",
      lastModified: new Date("2026-12-11"),
      changeFrequency: "weekly",
      priority: 1,
    },
  ];
}
