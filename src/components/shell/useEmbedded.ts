'use client';
import { useSyncExternalStore } from 'react';

const noopSubscribe = () => () => {};

/** true khi trang đang chạy trong iframe (khung điện thoại của /split ở chế độ thật). */
export function useEmbedded(): boolean {
  return useSyncExternalStore(noopSubscribe, () => window.self !== window.top, () => false);
}
