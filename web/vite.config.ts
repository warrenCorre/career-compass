import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { loadEnv, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

import { prerender } from './prerender.ts';

/** The picture in link previews. Messenger and Facebook only take one with a full address. */
function previewPicture(site: string): Plugin {
  const image = `${site.replace(/\/+$/, '')}/preview.jpg`;
  const tags = {
    'og:image': image,
    'og:image:width': '1200',
    'og:image:height': '630',
    'og:image:alt': 'CareerCompass: find the college course that fits you',
  };
  return {
    name: 'preview-picture',
    transformIndexHtml: () => [
      ...Object.entries(tags).map(([property, content]) => ({
        tag: 'meta',
        attrs: { property, content },
      })),
      { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
    ],
  };
}

export default defineConfig(({ mode }) => {
  const site = loadEnv(mode, import.meta.dirname).VITE_SITE_URL;
  return {
    plugins: [react(), tailwindcss(), prerender(mode), ...(site ? [previewPicture(site)] : [])],
    // The admin cookie only works on the site's own address, so /api has to be served from there too.
    server: { port: 5173, strictPort: true, proxy: { '/api': 'http://127.0.0.1:8000' } },
    test: { environment: 'jsdom' },
  };
});
