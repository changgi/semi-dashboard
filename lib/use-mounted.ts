"use client";

import { useEffect, useState } from "react";

/**
 * 서버 렌더(SSR)와 첫 클라이언트 렌더를 같게 유지하기 위한 훅.
 *
 * 현재 시각·시간대에 따라 달라지는 문구(시계, 인사말, "n분 전")는
 * 서버(UTC)와 브라우저(KST)의 값이 달라 React 하이드레이션 오류(#418)를 만든다.
 * 이 훅이 true가 되는 시점은 마운트 이후이므로, 그 전에는 자리표시자를 그린다.
 */
export function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}
