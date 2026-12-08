import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { dirname, resolve } from 'path';
import type { Plugin } from 'vite';
import { PUBLIC_ROUTE_META } from './src/lib/publicRouteMeta';

const SITE_URL = 'https://zeroherobudget.com';

const escapeAttr = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Files written next to index.html, one per public path other than "/". */
export const routeHeadFiles = Object.keys(PUBLIC_ROUTE_META)
  .filter((path) => path !== '/')
  .map((path) => `${path.slice(1)}.html`);

function setMeta(html: string, attr: 'name' | 'property', key: string, value: string) {
  const pattern = new RegExp(`(<meta ${attr}="${key}" content=")[^"]*(")`);
  if (!pattern.test(html)) throw new Error(`route head: index.html has no ${attr}="${key}" tag`);
  return html.replace(pattern, (_m, start, end) => `${start}${escapeAttr(value)}${end}`);
}

export function applyRouteHead(html: string, path: string, meta: { title: string; description: string }) {
  const url = `${SITE_URL}${path}`;
  let out = html.replace(/<title>[^<]*<\/title>/, () => `<title>${escapeAttr(meta.title)}</title>`);
  out = setMeta(out, 'name', 'description', meta.description);
  out = setMeta(out, 'property', 'og:url', url);
  out = setMeta(out, 'property', 'og:title', meta.title);
  out = setMeta(out, 'property', 'og:description', meta.description);
  out = setMeta(out, 'property', 'twitter:url', url);
  out = setMeta(out, 'name', 'twitter:title', meta.title);
  out = setMeta(out, 'name', 'twitter:description', meta.description);
  return out;
}

/**
 * Link-preview crawlers do not run JavaScript, so they only see the static
 * HTML. After the build, write a copy of index.html for each public path with
 * that page's own title, description and URL.
 */
export function routeHead(): Plugin {
  let outDir = 'dist';
  return {
    name: 'route-head',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const html = readFileSync(resolve(outDir, 'index.html'), 'utf8');
      for (const [path, meta] of Object.entries(PUBLIC_ROUTE_META)) {
        if (path === '/') continue;
        const file = resolve(outDir, `${path.slice(1)}.html`);
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, applyRouteHead(html, path, meta));
      }
    },
  };
}
