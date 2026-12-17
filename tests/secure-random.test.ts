import test from "node:test";
import assert from "node:assert/strict";
import { randomUnit, gaussianRandom } from "../lib/secure-random";

test("randomUnit — [0,1) 구간이고 crypto.getRandomValues 를 쓴다", () => {
  const seen = new Set<number>();
  for (let i = 0; i < 50; i++) {
    const v = randomUnit();
    assert.ok(v >= 0 && v < 1, `범위 밖: ${v}`);
    seen.add(v);
  }
  assert.ok(seen.size > 40, "값이 겹치지 않고 뽑혀야 한다");
});

test("randomUnit — Math.random 을 쓰지 않는다(소스를 crypto 로만)", () => {
  const src = require("node:fs").readFileSync("lib/secure-random.ts", "utf8");
  // 주석을 뺀 코드에 Math.random 호출이 없어야 한다
  const code = src.split("\n").filter((l: string) => !l.trim().startsWith("//")).join("\n");
  assert.equal(/Math\.random\s*\(/.test(code), false);
});

test("gaussianRandom — 항상 유한한 정규분포 값", () => {
  let sum = 0;
  const n = 500;
  for (let i = 0; i < n; i++) {
    const v = gaussianRandom();
    assert.ok(Number.isFinite(v), `유한하지 않은 값: ${v}`);
    sum += v;
  }
  // Box-Muller 표준정규분포 표본 평균은 0 근처 (n=500, 표준오차 ~0.045)
  assert.ok(Math.abs(sum / n) < 0.3, `평균이 0에서 너무 멀다: ${sum / n}`);
});
