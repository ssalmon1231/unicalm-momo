import { describe, expect, it } from 'vitest';
import { formatDateVi, formatVnd, formatVndSigned } from './format';

describe('formatVnd', () => {
  it('định dạng số dương', () => {
    expect(formatVnd(950000)).toBe('950.000đ');
    expect(formatVnd(1250000)).toBe('1.250.000đ');
    expect(formatVnd(0)).toBe('0đ');
  });
  it('số âm dùng dấu trừ chuẩn', () => {
    expect(formatVnd(-530000)).toBe('−530.000đ');
    expect(formatVnd(-206500)).toBe('−206.500đ');
  });
  it('có dấu', () => {
    expect(formatVndSigned(70000)).toBe('+70.000đ');
    expect(formatVndSigned(-530000)).toBe('−530.000đ');
  });
});

describe('formatDateVi', () => {
  it('ngày/tháng', () => {
    expect(formatDateVi('2027-01-20')).toBe('20/01');
    expect(formatDateVi('2027-01-20', true)).toBe('20/01/2027');
  });
});
