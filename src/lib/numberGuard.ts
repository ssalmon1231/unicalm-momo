/**
 * NUMBER GUARD — chặn câu Gemini viết có con số không nằm trong <facts>.
 * Chủ file: Người 2. Cho phép: số có trong facts (cả dạng đã chuẩn hóa) và số nhỏ ≤ 31 (ngày, số món, số kỳ).
 */

/** Tách mọi con số trong câu tiếng Việt, chuẩn hóa về số nguyên VND/số thường. */
export function extractNumbers(text: string): number[] {
  const out: number[] = [];
  // 950.000đ · 1.250.000 · 950k · 1,2tr · 1.2 triệu · 26,5k · 0,35 · 70%
  const re = /(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(k|nghìn|ngàn|tr|triệu|đ|%)?/gi;
  for (const m of text.matchAll(re)) {
    const raw = m[1];
    const unit = (m[2] ?? '').toLowerCase();
    let n: number;
    if (/^\d{1,3}(?:[.,]\d{3})+$/.test(raw)) n = Number(raw.replace(/[.,]/g, ''));
    else n = Number(raw.replace(',', '.'));
    if (unit === 'k' || unit === 'nghìn' || unit === 'ngàn') n *= 1_000;
    else if (unit === 'tr' || unit === 'triệu') n *= 1_000_000;
    if (Number.isFinite(n)) out.push(Math.round(n * 1000) / 1000);
  }
  return out;
}

/** Tập số được phép từ một object facts bất kỳ (duyệt sâu). */
export function allowedNumbers(facts: unknown): Set<number> {
  const set = new Set<number>();
  const walk = (v: unknown) => {
    if (typeof v === 'number' && Number.isFinite(v)) {
      set.add(v); set.add(Math.abs(v));
      if (v > 0 && v < 1) set.add(Math.round(v * 100)); // 0,35 → 35%
    } else if (typeof v === 'string') {
      for (const n of extractNumbers(v)) set.add(n);
    } else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  walk(facts);
  return set;
}

export function findStrayNumbers(text: string, allowed: Set<number>): number[] {
  return extractNumbers(text).filter((n) => !(n <= 31 && Number.isInteger(n)) && !allowed.has(n));
}

/**
 * Duyệt mọi chuỗi trong `value`; chuỗi có số lạ → thay bằng chuỗi cùng vị trí trong `fallback`.
 * Trả về giá trị đã sửa và cờ guardTripped.
 */
export function guardNumbers<T>(value: T, fallback: T, facts: unknown): { value: T; tripped: boolean } {
  const allowed = allowedNumbers(facts);
  let tripped = false;
  const walk = (v: unknown, fb: unknown): unknown => {
    if (typeof v === 'string') {
      if (findStrayNumbers(v, allowed).length > 0) {
        tripped = true;
        return typeof fb === 'string' ? fb : v.replace(/\d[\d.,]*\s*(k|nghìn|ngàn|tr|triệu|đ|%)?/gi, '').trim();
      }
      return v;
    }
    if (Array.isArray(v)) return v.map((x, i) => walk(x, Array.isArray(fb) ? fb[i] ?? fb[fb.length - 1] : undefined));
    if (v && typeof v === 'object') {
      const o: Record<string, unknown> = {};
      for (const [k, x] of Object.entries(v)) o[k] = walk(x, fb && typeof fb === 'object' ? (fb as Record<string, unknown>)[k] : undefined);
      return o;
    }
    return v;
  };
  return { value: walk(value, fallback) as T, tripped };
}
