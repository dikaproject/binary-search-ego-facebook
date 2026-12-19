import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  // Path relatif agar hasil build bisa di-hosting di subfolder (GitHub Pages / Netlify).
  // Catatan: buka lewat server (npm run preview), bukan dobel-klik index.html (file://).
  base: './',
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        poster: resolve(import.meta.dirname, 'poster/index.html'),
      },
    },
  },
  worker: { format: 'es' },
  test: { include: ['tests/**/*.test.js'] },
});
