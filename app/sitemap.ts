import type { MetadataRoute } from "next";

const BASE = "https://semi-dashboard.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/report", "/stock"].map((path) => ({
    url: BASE + path,
    lastModified: new Date("2026-12-08"),
  }));
}
