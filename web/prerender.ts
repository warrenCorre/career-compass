import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

import { createServer, type Plugin } from 'vite';

/** Puts the text of the landing and privacy pages in their HTML, so they show before the JavaScript has loaded. */
export function prerender(mode: string): Plugin {
  return {
    name: 'prerender',
    apply: 'build',
    async writeBundle({ dir }) {
      const server = await createServer({
        mode,
        appType: 'custom',
        logLevel: 'error',
        server: { middlewareMode: true, ws: false },
      });
      try {
        const { render } = await server.ssrLoadModule('/src/prerender.tsx');
        const empty = readFileSync(`${dir}/index.html`, 'utf8');
        const page = (path: string) => {
          const html: string = render(path);
          // React puts what belongs in the head first.
          const [head] = /^(<title>.*?<\/title>|<(meta|link)[^>]*>)*/.exec(html)!;
          // Hosts answer every other path, such as /admin, with the landing page's file.
          const check = `if (!location.pathname.match(/^${path.replace('/', '\\/')}\\/?$/)) document.getElementById('root').textContent = ''`;
          return empty
            .replace(/<title>.*?<\/title>/, '')
            .replace(/<meta\s+name="description"[^>]*>/, () => head)
            .replace(
              '<div id="root"></div>',
              () => `<div id="root">${html.slice(head.length)}</div><script>${check}</script>`,
            );
        };
        writeFileSync(`${dir}/index.html`, page('/'));
        mkdirSync(`${dir}/privacy`, { recursive: true });
        writeFileSync(`${dir}/privacy/index.html`, page('/privacy'));
      } finally {
        await server.close();
      }
    },
  };
}
