// Test untuk fungsi format di src/ui/format.js.
import { describe, it, expect } from 'vitest';
import { formatDuration, percentSlower } from '../src/ui/format.js';

describe('formatDuration', () => {
  it('di bawah 1.000 ns memakai satuan ns dengan 2 desimal', () => {
    expect(formatDuration(12.5)).toBe('12,50 ns');
    expect(formatDuration(0)).toBe('0,00 ns');
    expect(formatDuration(999)).toBe('999,00 ns');
  });

  it('1.000 sampai di bawah 1.000.000 ns memakai satuan µs', () => {
    expect(formatDuration(1000)).toBe('1,00 µs');
    expect(formatDuration(1500)).toBe('1,50 µs');
    expect(formatDuration(459000)).toBe('459,00 µs');
  });

  it('1.000.000 ns ke atas memakai satuan ms', () => {
    expect(formatDuration(2500000)).toBe('2,50 ms');
    expect(formatDuration(12345678)).toBe('12,35 ms');
  });
});

describe('percentSlower', () => {
  it('menghitung persen selisih rekursif terhadap iteratif (1 desimal)', () => {
    expect(percentSlower(100, 150)).toBe(50);
    expect(percentSlower(200, 150)).toBe(-25);
    expect(percentSlower(252.31, 459)).toBe(81.9);
  });

  it('mengembalikan null untuk masukan tidak valid', () => {
    expect(percentSlower(0, 10)).toBeNull();
    expect(percentSlower(-5, 10)).toBeNull();
    expect(percentSlower(NaN, 10)).toBeNull();
    expect(percentSlower(10, undefined)).toBeNull();
  });
});
