import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';

const media = JSON.parse(readFileSync(new URL('./src/media.json', import.meta.url), 'utf8'));

// <x-pic name="arch-moulding" alt="..." sizes="..." class="..." loading="eager" fetchpriority="high">
// becomes a static <picture> with AVIF + WebP sources at every real size.
function pictures() {
  return {
    name: 'x-pic',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html.replace(/<x-pic\s+([\s\S]*?)\/?>/g, (_, attrs) => {
          const a = Object.fromEntries([...attrs.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
          const m = media[a.name];
          if (!m) throw new Error(`x-pic: unknown image "${a.name}"`);
          if (!a.alt) throw new Error(`x-pic: "${a.name}" needs alt text`);
          const set = (ext) => m.sizes.map((w) => `/media/${a.name}-${w}.${ext} ${w}w`).join(', ');
          const sizes = a.sizes || '100vw';
          const cls = a.class ? ` class="${a.class}"` : '';
          const pr = a.fetchpriority ? ` fetchpriority="${a.fetchpriority}"` : '';
          return `<picture${cls}><source type="image/avif" srcset="${set('avif')}" sizes="${sizes}">` +
            `<source type="image/webp" srcset="${set('webp')}" sizes="${sizes}">` +
            `<img src="/media/${a.name}-${m.sizes.at(-1)}.webp" width="${m.w}" height="${m.h}" alt="${a.alt}" ` +
            `loading="${a.loading || 'lazy'}" decoding="async"${pr}></picture>`;
        });
      },
    },
  };
}

// Inline the (small) CSS file so it never blocks the first paint.
function inlineCss() {
  return {
    name: 'inline-css',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!ctx.bundle) return html;
        for (const [name, chunk] of Object.entries(ctx.bundle)) {
          if (!name.endsWith('.css') || chunk.type !== 'asset') continue;
          const re = new RegExp(`<link[^>]+href="/${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>`);
          if (re.test(html)) { html = html.replace(re, () => `<style>${chunk.source}</style>`); delete ctx.bundle[name]; }
        }
        return html;
      },
    },
  };
}

export default defineConfig({
  plugins: [pictures(), inlineCss()],
  build: { target: 'es2020', cssCodeSplit: false, assetsInlineLimit: 0 },
});
