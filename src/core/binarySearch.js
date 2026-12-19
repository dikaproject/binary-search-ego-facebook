/**
 * Binary Search — versi iteratif dan rekursif.
 *
 * Semua fungsi mensyaratkan `arr` sudah terurut naik menurut `compare`.
 * Operasi dasar yang dihitung pada analisis kompleksitas adalah satu pemanggilan `compare`
 * per iterasi / per pemanggilan rekursif.
 */

/**
 * Binary search iteratif.
 * @returns {number} indeks target, atau -1 jika tidak ditemukan.
 * Waktu: O(log n) · Ruang tambahan: O(1)
 */
export function binarySearchIterative(arr, target, compare) {
  let lo = 0;
  let hi = arr.length - 1;
  while (lo <= hi) {
    const mid = lo + ((hi - lo) >> 1);
    const cmp = compare(arr[mid], target);
    if (cmp === 0) return mid;
    if (cmp < 0) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}

/**
 * Binary search rekursif.
 * Relasi rekurensi: T(n) = T(n/2) + c  →  T(n) = O(log n)
 * Ruang tambahan: O(log n) untuk tumpukan pemanggilan.
 * @returns {number} indeks target, atau -1 jika tidak ditemukan.
 */
export function binarySearchRecursive(arr, target, compare, lo = 0, hi = arr.length - 1) {
  if (lo > hi) return -1;
  const mid = lo + ((hi - lo) >> 1);
  const cmp = compare(arr[mid], target);
  if (cmp === 0) return mid;
  if (cmp < 0) return binarySearchRecursive(arr, target, compare, mid + 1, hi);
  return binarySearchRecursive(arr, target, compare, lo, mid - 1);
}

/**
 * Lower bound iteratif: indeks pertama dengan arr[i] >= target (arr.length jika tidak ada).
 * Dipakai untuk mencari kemunculan pertama pada data yang punya nilai kembar (jumlah teman).
 */
export function lowerBoundIterative(arr, target, compare) {
  let lo = 0;
  let hi = arr.length;
  while (lo < hi) {
    const mid = lo + ((hi - lo) >> 1);
    if (compare(arr[mid], target) < 0) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Lower bound rekursif (rentang setengah terbuka [lo, hi)). */
export function lowerBoundRecursive(arr, target, compare, lo = 0, hi = arr.length) {
  if (lo >= hi) return lo;
  const mid = lo + ((hi - lo) >> 1);
  if (compare(arr[mid], target) < 0) return lowerBoundRecursive(arr, target, compare, mid + 1, hi);
  return lowerBoundRecursive(arr, target, compare, lo, mid);
}

/** Upper bound iteratif: indeks pertama dengan arr[i] > target (arr.length jika tidak ada). */
export function upperBoundIterative(arr, target, compare) {
  let lo = 0;
  let hi = arr.length;
  while (lo < hi) {
    const mid = lo + ((hi - lo) >> 1);
    if (compare(arr[mid], target) <= 0) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Upper bound rekursif (rentang setengah terbuka [lo, hi)). */
export function upperBoundRecursive(arr, target, compare, lo = 0, hi = arr.length) {
  if (lo >= hi) return lo;
  const mid = lo + ((hi - lo) >> 1);
  if (compare(arr[mid], target) <= 0) return upperBoundRecursive(arr, target, compare, mid + 1, hi);
  return upperBoundRecursive(arr, target, compare, lo, mid);
}

/**
 * Versi terlacak untuk visualisasi di tab Cari (tidak dipakai saat mengukur waktu).
 * Setiap langkah mencatat rentang aktif, posisi mid, hasil perbandingan, dan kedalaman pemanggilan.
 * @param {'iterative' | 'recursive'} mode
 * @returns {{ index: number, steps: Array<{lo:number, mid:number, hi:number, cmp:-1|0|1, depth:number}> }}
 */
export function traceSearch(arr, target, compare, mode) {
  const steps = [];
  const record = (lo, mid, hi, depth) => {
    const cmp = Math.sign(compare(arr[mid], target));
    steps.push({ lo, mid, hi, cmp, depth });
    return cmp;
  };

  if (mode === 'iterative') {
    let lo = 0;
    let hi = arr.length - 1;
    while (lo <= hi) {
      const mid = lo + ((hi - lo) >> 1);
      const cmp = record(lo, mid, hi, 1);
      if (cmp === 0) return { index: mid, steps };
      if (cmp < 0) lo = mid + 1;
      else hi = mid - 1;
    }
    return { index: -1, steps };
  }

  const recurse = (lo, hi, depth) => {
    if (lo > hi) return -1;
    const mid = lo + ((hi - lo) >> 1);
    const cmp = record(lo, mid, hi, depth);
    if (cmp === 0) return mid;
    return cmp < 0 ? recurse(mid + 1, hi, depth + 1) : recurse(lo, mid - 1, depth + 1);
  };
  return { index: recurse(0, arr.length - 1, 1), steps };
}

/** Peta nama algoritma → fungsi, dipakai mesin benchmark. */
export const ALGORITHMS = {
  iterative: binarySearchIterative,
  recursive: binarySearchRecursive,
};
