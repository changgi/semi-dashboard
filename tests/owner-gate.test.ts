import test from "node:test";
import assert from "node:assert/strict";
import { evaluateGate, safeEqual, OWNER_COOKIE } from "../lib/owner-gate";

const SITE = "https://semi-dashboard.vercel.app";
const OWNER = "d0419f0b7c1e4c0f9c8b2a6d5e3f1a2b";
const CRON = "cron-secret-value";

const gate = (method: string, headers: Record<string, string>, extra: Partial<Parameters<typeof evaluateGate>[0]> = {}) =>
  evaluateGate({ method, url: `${SITE}/api/portfolio`, headers, ...extra });

test("curl 처럼 아무 신호도 없으면 읽기도 거부한다", () => {
  const d = gate("GET", { "user-agent": "curl/8.7.1" });
  assert.equal(d.allow, false);
  assert.equal(d.reason, "no-signal");
});

test("브라우저의 같은 출처 fetch 는 통과한다", () => {
  assert.deepEqual(gate("GET", { "sec-fetch-site": "same-origin" }), { allow: true, reason: "same-origin" });
  assert.deepEqual(gate("POST", { "sec-fetch-site": "same-origin" }), { allow: true, reason: "same-origin" });
});

test("주소창 직접 열기(sec-fetch-site: none)는 통과한다", () => {
  assert.equal(gate("GET", { "sec-fetch-site": "none" }).allow, true);
});

test("다른 사이트에서 온 요청은 거부한다", () => {
  assert.deepEqual(gate("POST", { "sec-fetch-site": "cross-site" }), { allow: false, reason: "cross-site" });
  assert.deepEqual(gate("POST", { "sec-fetch-site": "same-site" }), { allow: false, reason: "cross-site" });
});

test("Origin 이 우리 호스트가 아니면 거부, 같으면 통과", () => {
  assert.equal(gate("POST", { origin: "https://evil.example" }).reason, "origin-mismatch");
  assert.equal(gate("POST", { origin: SITE }).reason, "origin-match");
});

test("Referer 로도 같은 출처를 증명할 수 있다", () => {
  assert.equal(gate("GET", { referer: `${SITE}/stock/NVDA` }).reason, "referer-match");
  assert.equal(gate("GET", { referer: "https://evil.example/a" }).reason, "referer-mismatch");
});

test("신호 없는 읽기라도 브라우저 UA 면 통과한다(구형 브라우저·SSR 대비)", () => {
  const d = gate("GET", { "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) Safari/604.1" });
  assert.deepEqual(d, { allow: true, reason: "no-signal-browser-read" });
});

test("신호 없는 쓰기는 브라우저 UA 여도 거부한다", () => {
  const d = gate("POST", { "user-agent": "Mozilla/5.0 Chrome/120.0.0.0" });
  assert.deepEqual(d, { allow: false, reason: "no-signal" });
});

test("OWNER_TOKEN 이 설정되면 그것이 유일한 경계다", () => {
  const withToken = { ownerToken: OWNER };
  assert.equal(gate("GET", {}, withToken).reason, "token-required");
  // 같은 출처 브라우저라도 토큰이 없으면 막는다
  assert.equal(gate("GET", { "sec-fetch-site": "same-origin" }, withToken).reason, "token-required");
  // 헤더·Bearer·쿠키 셋 다 통과해야 한다
  assert.equal(gate("GET", { "x-owner-token": OWNER }, withToken).reason, "owner-token-header");
  assert.equal(gate("GET", { authorization: `Bearer ${OWNER}` }, withToken).reason, "owner-token-bearer");
  assert.equal(gate("GET", { cookie: `theme=dark; ${OWNER_COOKIE}=${OWNER}` }, withToken).reason, "owner-cookie");
  // 틀린 값은 거부
  assert.equal(gate("GET", { "x-owner-token": OWNER.slice(0, -1) }, withToken).allow, false);
});

test("쿠키 값은 퍼센트 인코딩을 풀어서 비교한다", () => {
  const d = gate("GET", { cookie: `${OWNER_COOKIE}=${encodeURIComponent(OWNER)}` }, { ownerToken: OWNER });
  assert.equal(d.reason, "owner-cookie");
});

test("내부 호출 키(CRON_SECRET)는 서버 간 호출을 통과시킨다", () => {
  const extra = { cronSecret: CRON };
  assert.equal(gate("GET", { "x-internal-key": CRON }, extra).reason, "internal-key");
  assert.equal(gate("GET", { "x-internal-key": "wrong" }, extra).allow, false);
  // CRON_SECRET 이 없으면 내부 키 헤더는 아무 힘이 없다
  assert.equal(gate("GET", { "x-internal-key": CRON, "user-agent": "curl/8" }).allow, false);
});

test("내부 키는 OWNER_TOKEN 이 설정된 뒤에도 동작한다(크론 연쇄 보호)", () => {
  const d = gate("GET", { "x-internal-key": CRON }, { cronSecret: CRON, ownerToken: OWNER });
  assert.equal(d.reason, "internal-key");
});

test("safeEqual 은 길이가 다르면 false, 같으면 true", () => {
  assert.equal(safeEqual("abc", "abc"), true);
  assert.equal(safeEqual("abc", "abcd"), false);
  assert.equal(safeEqual("", ""), false);
  assert.equal(safeEqual("abc", "abd"), false);
});

test("알 수 없는 메서드는 거부한다", () => {
  assert.deepEqual(gate("TRACE", { "sec-fetch-site": "same-origin" }), { allow: false, reason: "bad-method" });
});
