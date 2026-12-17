// lib/secure-random.ts — 암호학적 난수 도우미 (Math.random 대체)
//
// Monte Carlo 시뮬레이션·재시도 지터처럼 "보안용은 아니지만 예측 불가가 바람직한" 값도
// crypto.getRandomValues 로 뽑는다. Node 20+ 와 모든 브라우저에 globalThis.crypto 가 있다.
// 2026-12-18 (4차 보안 강화): 스캔에서 검토필요로 잡힌 Math.random() 을 모두 이 모듈로 모았다.

const TWO_POW_32 = 0x1_0000_0000;

type CryptoLike = { getRandomValues?: (array: Uint32Array) => Uint32Array };

/** [0, 1) 구간의 암호학적 균등 난수 */
export function randomUnit(): number {
  const c = (globalThis as { crypto?: CryptoLike }).crypto;
  if (!c || typeof c.getRandomValues !== "function") {
    throw new Error("crypto.getRandomValues 를 쓸 수 없습니다");
  }
  const buf = new Uint32Array(1);
  c.getRandomValues(buf);
  return buf[0] / TWO_POW_32;
}

/** Box-Muller 정규분포 난수 (Monte Carlo 시뮬레이션용) */
export function gaussianRandom(): number {
  const u1 = randomUnit() || 1e-10;
  const u2 = randomUnit();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}
