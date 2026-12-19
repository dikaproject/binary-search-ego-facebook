// Teks analisis dan pseudocode yang dipakai bersama oleh halaman Analisis dan poster.

export const PSEUDO_ITERATIVE = `function binarySearchIteratif(A, x):
    lo ← 0
    hi ← n − 1
    while lo ≤ hi do
        mid ← lo + ⌊(hi − lo) / 2⌋
        if A[mid] = x then return mid
        else if A[mid] < x then lo ← mid + 1
        else hi ← mid − 1
    return −1`;

export const PSEUDO_RECURSIVE = `function binarySearchRekursif(A, x, lo, hi):
    if lo > hi then return −1
    mid ← lo + ⌊(hi − lo) / 2⌋
    if A[mid] = x then return mid
    else if A[mid] < x then
        return binarySearchRekursif(A, x, mid + 1, hi)
    else
        return binarySearchRekursif(A, x, lo, mid − 1)`;

/** Rumus (LaTeX) analisis kompleksitas. */
export const TEX = {
  iterWorst: String.raw`C_{worst}(n) = C_{worst}\left(\left\lfloor \tfrac{n}{2} \right\rfloor\right) + 1,\quad C_{worst}(1) = 1 \;\Rightarrow\; C_{worst}(n) = \lfloor \log_2 n \rfloor + 1 \in \Theta(\log n)`,
  iterLoop: String.raw`n \rightarrow \tfrac{n}{2} \rightarrow \tfrac{n}{4} \rightarrow \dots \rightarrow \tfrac{n}{2^k} = 1 \;\Rightarrow\; k = \log_2 n`,
  recRelation: String.raw`T(n) = \begin{cases} c, & n \le 1 \\ T\left(\tfrac{n}{2}\right) + c, & n > 1 \end{cases}`,
  recSubstitution: String.raw`\begin{aligned} T(n) &= T\left(\tfrac{n}{2}\right) + c = T\left(\tfrac{n}{4}\right) + 2c = \dots = T\left(\tfrac{n}{2^k}\right) + kc \\ &\text{dengan } \tfrac{n}{2^k} = 1 \Rightarrow k = \log_2 n \\ T(n) &= c + c\log_2 n \in \Theta(\log n) \end{aligned}`,
  master: String.raw`a = 1,\; b = 2,\; f(n) = \Theta(1) = \Theta\left(n^{\log_b a}\right) = \Theta(n^0) \;\Rightarrow\; \text{kasus 2: } T(n) = \Theta\left(n^{\log_b a}\log n\right) = \Theta(\log n)`,
};

export const COMPLEXITY_TABLE = [
  ['Best case', 'Θ(1)', 'Θ(1)'],
  ['Average case', 'Θ(log n)', 'Θ(log n)'],
  ['Worst case', 'Θ(log n)', 'Θ(log n)'],
  ['Ruang tambahan', 'O(1)', 'O(log n) — call stack'],
];
