// Router sederhana berbasis hash (#/cari, #/benchmark, ...) — cocok untuk hosting statis.

export const ROUTES = [
  { path: '/', label: 'Beranda' },
  { path: '/cari', label: 'Cari' },
  { path: '/benchmark', label: 'Benchmark' },
  { path: '/analisis', label: 'Analisis' },
];

export function currentPath() {
  const path = location.hash.replace(/^#/, '') || '/';
  return ROUTES.some((r) => r.path === path) ? path : '/';
}

/**
 * @param {Record<string, () => Promise<{render: Function}>>} pages pemuat halaman per path
 * @param {(path: string) => void} onNavigate dipanggil setiap kali halaman berganti
 */
export function startRouter(pages, onNavigate) {
  const go = async () => {
    const path = currentPath();
    onNavigate(path);
    const page = await pages[path]();
    page.render();
    window.scrollTo({ top: 0 });
    // Aksesibilitas: judul tab mengikuti halaman, fokus pindah ke konten utama.
    document.title = `${ROUTES.find((r) => r.path === path).label} · Binary Search · Graf Sosial Facebook`;
    document.getElementById('main')?.focus({ preventScroll: true });
  };
  window.addEventListener('hashchange', go);
  go();
}
