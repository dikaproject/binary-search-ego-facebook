import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/600.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/pages.css';

import { loadDataset } from './data/loadDataset.js';
import { buildCollections } from './data/collections.js';
import { h, mount } from './ui/dom.js';
import { ROUTES, startRouter } from './ui/router.js';
import { initTheme, toggleTheme } from './ui/theme.js';
import * as home from './ui/pages/home.js';
import * as search from './ui/pages/search.js';
import * as benchmark from './ui/pages/benchmark.js';
import * as analysis from './ui/pages/analysis.js';

initTheme();

const app = document.getElementById('app');
const main = h('main', { id: 'main', tabindex: '-1' });
const navLinks = ROUTES.map((r) => h('a', { href: `#${r.path}` }, r.label));

const sunIcon =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';

mount(
  app,
  h(
    'header',
    { class: 'app-header' },
    h(
      'div',
      { class: 'container' },
      h(
        'a',
        { class: 'brand', href: '#/' },
        h('span', { class: 'brand-mark', 'aria-hidden': 'true' }, 'BS'),
        h('span', {}, 'Binary Search', h('small', {}, 'SNAP ego-Facebook')),
      ),
      h('nav', { class: 'nav', 'aria-label': 'Navigasi utama' }, navLinks),
      h(
        'div',
        { class: 'header-actions' },
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Ganti tema terang/gelap', title: 'Ganti tema', html: sunIcon, onclick: toggleTheme }),
      ),
    ),
  ),
  h('div', { class: 'container' }, main),
  h(
    'footer',
    { class: 'app-footer' },
    h(
      'div',
      { class: 'container' },
      h('span', {}, 'Tugas Besar Analisis Kompleksitas Algoritma · Kelompok S1IF-13-06'),
      h('span', {}, 'Data: Stanford SNAP ego-Facebook (McAuley & Leskovec, 2012)'),
    ),
  ),
);

mount(main, h('div', { class: 'empty' }, h('div', { class: 'spinner' }), h('p', {}, 'Memuat dataset ego-Facebook…')));

try {
  const dataset = await loadDataset();
  const ctx = { dataset, collections: buildCollections(dataset), container: main };
  const page = (module) => async () => ({ render: () => module.render(main, ctx) });

  startRouter(
    { '/': page(home), '/cari': page(search), '/benchmark': page(benchmark), '/analisis': page(analysis) },
    (path) => navLinks.forEach((a) => (a.getAttribute('href') === `#${path}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'))),
  );
} catch (error) {
  mount(
    main,
    h(
      'div',
      { class: 'empty' },
      h('h3', {}, 'Dataset gagal dimuat'),
      h('p', {}, `${error.message}. Pastikan file public/data/ego-facebook.json ada (jalankan npm run prepare-data).`),
    ),
  );
}
