import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/**
 * 구조 시험 — "개인 자산을 만지는 라우트는 반드시 게이트를 지난다"를 소스에서 확인한다.
 * 라우트를 새로 추가하면서 게이트를 빠뜨리면 이 시험이 깨진다.
 */

const ROOT = process.cwd();
const API_DIR = join(ROOT, "app", "api");

const PERSONAL_TABLES = [
  "portfolio_holdings",
  "portfolio_trades",
  "portfolio_decisions",
  "journal_trades",
  "journal_daily_snapshots",
  "journal_signal_tracking",
  "journal_weekly_reviews",
  "price_alerts",
  "price_alert_triggers",
  "investment_theses",
  "trade_journal",
  "alerts",
];

/** 라우트 파일 경로를 Next.js 경로로 바꾼다: app/api/portfolio/add/route.ts → /api/portfolio/add */
function routePath(file: string): string {
  return "/" + file.slice(ROOT.length + 1).replace(/^app\//, "").replace(/\/route\.ts$/, "");
}

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (entry === "route.ts") out.push(p);
  }
  return out;
}

const routeFiles = walk(API_DIR);
const routeSources = new Map(routeFiles.map((f) => [f, readFileSync(f, "utf8")]));

test("라우트를 실제로 찾았다", () => {
  assert.ok(routeFiles.length > 100, `라우트 ${routeFiles.length}개`);
});

test("개인 자산 테이블을 만지는 라우트는 모두 게이트를 부른다", () => {
  const offenders: string[] = [];
  for (const [file] of routeSources) {
    const src = routeSources.get(file)!;
    const path = routePath(file);
    if (path.startsWith("/api/cron")) continue; // 크론은 denyUnlessCronOrOwner 로 따로 본다
    if (path === "/api/owner-login") continue; // 로그인 라우트 자체

    const touchesPersonal = PERSONAL_TABLES.some((t) => new RegExp(`from\\(\\s*["']${t}["']`).test(src));
    if (!touchesPersonal) continue;

    // 자체 CRON_SECRET 게이트가 이미 있는 라우트(진단·백필용)는 제외
    if (src.includes("CRON_SECRET") && !src.includes("denyUnlessOwner")) continue;

    if (!src.includes("denyUnlessOwner")) offenders.push(path);
  }
  assert.deepEqual(offenders, [], `게이트 없는 라우트: ${offenders.join(", ")}`);
});

/**
 * 포트폴리오·매매일지에서 파생한 값을 돌려주는 라우트.
 * 직접 개인 테이블을 읽지 않고 내부 호출로 가져오기 때문에 위 시험을 빠져나간다
 * (2026-12-12 실측: /api/todays-focus 가 무인증 200 으로 portfolioHealth·lossPct 를 반환).
 */
const PORTFOLIO_ENDPOINTS = new Set([
  "portfolio",
  "portfolio-diagnosis",
  "portfolio-risk",
  "portfolio-alerts",
  "portfolio-analytics",
  "portfolio-consolidated",
  "portfolio-manage",
  "recovery-path",
  "exit-strategy",
  "journal",
  "price-alerts",
]);

/** 라우트 소스가 부르는 내부 API 이름(첫 세그먼트) */
function referencedEndpoints(src: string): Set<string> {
  const out = new Set<string>();
  for (const m of src.matchAll(/\/api\/([a-z0-9\-[\]]+)/g)) {
    out.add(m[1]);
  }
  return out;
}

test("포트폴리오 파생 라우트는 게이트를 부른다", () => {
  const offenders: string[] = [];
  for (const [file, src] of routeSources) {
    const path = routePath(file);
    if (path.startsWith("/api/cron")) continue; // 크론은 CRON_SECRET 으로 판정
    if (path === "/api/dashboard-preload") continue; // 워밍업 전용 — 응답에 값을 담지 않는다
    if (path === "/api/owner-login") continue; // 게이트를 여는 라우트 자신
    if (src.includes("denyUnlessOwner")) continue;

    const personal = [...referencedEndpoints(src)].filter((e) => PORTFOLIO_ENDPOINTS.has(e));
    if (personal.length > 0) offenders.push(`${path} → ${personal.join(",")}`);
  }
  assert.deepEqual(offenders, [], `게이트 없는 파생 라우트: ${offenders.join(" | ")}`);
});

test("게이트를 부르는 라우트는 핸들러마다 한 번씩 부른다", () => {
  const problems: string[] = [];
  for (const [file, src] of routeSources) {
    if (!src.includes("denyUnlessOwner")) continue;
    const handlers = (src.match(/export\s+async\s+function\s+(GET|POST|PUT|PATCH|DELETE)/g) || []).length;
    const calls = (src.match(/denyUnlessOwner\(/g) || []).length;
    if (calls < handlers) problems.push(`${routePath(file)} handlers=${handlers} calls=${calls}`);
  }
  assert.deepEqual(problems, [], problems.join("\n"));
});

test("게이트 호출은 핸들러 첫 문장 근처에 있다(우회 경로 방지)", () => {
  const problems: string[] = [];
  for (const [file, src] of routeSources) {
    if (!src.includes("denyUnlessOwner(")) continue;
    const re = /export\s+async\s+function\s+(GET|POST|PUT|PATCH|DELETE)[\s\S]{0,400}?\{([\s\S]{0,200})/g;
    for (const m of src.matchAll(re)) {
      if (!m[2].includes("denyUnlessOwner(")) problems.push(`${routePath(file)} ${m[1]}`);
    }
  }
  assert.deepEqual(problems, [], problems.join("\n"));
});

test("x-vercel-cron 헤더는 CRON_SECRET 이 없을 때만 신뢰한다", () => {
  const problems: string[] = [];
  for (const [file, src] of routeSources) {
    if (!src.includes("isVercelCron")) continue;
    if (src.includes("isVercelCron ||")) problems.push(routePath(file));
  }
  assert.deepEqual(problems, [], `위조 가능한 헤더 단독 신뢰: ${problems.join(", ")}`);
});

test("내부 호출(daily-snapshot 등)은 internalFetch 로 헤더를 붙인다", () => {
  const problems: string[] = [];
  const patterns = [/\}\/api\//g, /new URL\("\/api\//g];
  for (const [file, src] of routeSources) {
    for (const line of src.split("\n")) {
      if (!/fetch\(/.test(line)) continue;
      if (/internalFetch\(/.test(line)) continue;
      if (patterns.some((p) => p.test(line))) problems.push(`${routePath(file)}: ${line.trim()}`);
      patterns.forEach((p) => (p.lastIndex = 0));
    }
  }
  assert.deepEqual(problems, [], problems.join("\n"));
});
