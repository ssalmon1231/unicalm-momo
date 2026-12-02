/**
 * Lưu cục bộ dữ liệu hồ sơ tự khai (chủ: Hào).
 * Chỉ giữ bản nháp để điền lại form và cờ "đã xem màn chào"; số liệu chuẩn nằm ở server.
 */
import type { ProfileInput } from '@/types';

export const PROFILE_INPUT_KEY = 'unicalm.profileInput';
export const WELCOME_SEEN_KEY = 'unicalm.welcomeSeen';
/** Sự kiện nội bộ để useSyncExternalStore cập nhật ngay khi bấm "Xem hồ sơ mẫu". */
const WELCOME_EVENT = 'unicalm:welcome-seen';

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null; // trình duyệt chặn localStorage (chế độ riêng tư) → coi như chưa có
  }
}

function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Không lưu được cũng không chặn luồng chính.
  }
}

export function loadProfileInput(): ProfileInput | null {
  const raw = read(PROFILE_INPUT_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as ProfileInput;
  } catch {
    return null;
  }
}

export function saveProfileInput(input: ProfileInput) {
  write(PROFILE_INPUT_KEY, JSON.stringify(input));
}

export function clearProfileInput() {
  try {
    window.localStorage.removeItem(PROFILE_INPUT_KEY);
  } catch {
    // bỏ qua
  }
}

export function isWelcomeSeen(): boolean {
  return read(WELCOME_SEEN_KEY) === '1';
}

export function setWelcomeSeen() {
  write(WELCOME_SEEN_KEY, '1');
  try {
    window.dispatchEvent(new Event(WELCOME_EVENT));
  } catch {
    // bỏ qua
  }
}

/** Nghe thay đổi cờ đã xem ở tab khác hoặc ngay trong tab này. */
export function subscribeWelcome(cb: () => void): () => void {
  window.addEventListener('storage', cb);
  window.addEventListener(WELCOME_EVENT, cb);
  return () => {
    window.removeEventListener('storage', cb);
    window.removeEventListener(WELCOME_EVENT, cb);
  };
}
