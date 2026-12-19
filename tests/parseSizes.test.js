import { describe, it, expect } from 'vitest';
import { parseSizes, parseQueryNumber } from '../src/ui/parseSizes.js';

describe('parseSizes', () => {
  it('membuang 0, duplikat, bukan angka, dan nilai di atas batas, lalu mengurutkan', () => {
    const { sizes, warnings } = parseSizes('10, 0, abc, 10, 99999, 5', 4039);
    expect(sizes).toEqual([5, 10]);
    expect(warnings).toHaveLength(4); // 0, abc, 10 kembar, 99999
  });

  it('ukuran kembar diberi peringatan', () => {
    const { sizes, warnings } = parseSizes('10, 10', 100);
    expect(sizes).toEqual([10]);
    expect(warnings).toEqual(['Ukuran 10 sudah ada']);
  });

  it('menerima array angka dan pemisah spasi/titik koma', () => {
    expect(parseSizes([20, 1, 20], 100).sizes).toEqual([1, 20]);
    expect(parseSizes('1 10;100', 1000).sizes).toEqual([1, 10, 100]);
  });

  it('desimal dan negatif ditolak dengan peringatan', () => {
    const { sizes, warnings } = parseSizes('2.5, -3, 7', 100);
    expect(sizes).toEqual([7]);
    expect(warnings).toHaveLength(2);
  });

  it('format ribuan Indonesia (88.234) dibaca sebagai bilangan bulat', () => {
    expect(parseSizes('1.000, 88.234', 88234).sizes).toEqual([1000, 88234]);
  });
});

describe('parseQueryNumber', () => {
  it('mengembalikan angka untuk bilangan bulat ≥ 0', () => {
    expect(parseQueryNumber('42')).toEqual({ value: 42 });
    expect(parseQueryNumber(' 0 ')).toEqual({ value: 0 });
  });

  it('mengembalikan pesan error untuk input tidak valid', () => {
    for (const bad of ['', '  ', 'abc', '-1', '2.5', '1e3']) {
      expect(parseQueryNumber(bad).error).toBeTypeOf('string');
    }
  });
});
