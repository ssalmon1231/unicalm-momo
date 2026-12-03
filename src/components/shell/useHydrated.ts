'use client';
import { useSyncExternalStore } from 'react';

const noopSubscribe = () => () => {};

/**
 * true khi đã chạy trên trình duyệt (sau hydrate). Dùng để chưa vẽ dữ liệu cá nhân
 * trong lần render đầu — tránh cảnh hồ sơ mẫu hiện lên rồi mới nhảy sang màn chào.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}
