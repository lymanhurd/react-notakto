// Makes the 1200×630 link-preview images in public/images/og/ (one JPEG per og:image name).
//
// Usage: npm run build && npx vite preview --port 4173, then in another shell:
//   NODE_PATH=$(npm root -g) node scripts/og-images.mjs [http://localhost:4173]
//
// For each page in dist/sitemap.xml (plus /progress/), it reads the page's og:image,
// title and tagline (from og:image:alt), takes a screenshot of the page from its
// heading down, and draws a card: the title and tagline on the left, the screenshot on
// the right. The home page's image is the site card with the logo. Needs Playwright.
import { createRequire } from 'module';
import { readFileSync, mkdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

// Playwright is not a project dependency: use any installed copy (require finds global ones).
const { chromium } = createRequire(import.meta.url)('playwright');

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const base = process.argv[2] ?? 'http://localhost:4173';
const outDir = resolve(root, 'public/images/og');
mkdirSync(outDir, { recursive: true });

const sitemap = readFileSync(resolve(root, 'dist/sitemap.xml'), 'utf8');
const paths = [...sitemap.matchAll(/<loc>https:\/\/[^/]+(\/[^<]*)<\/loc>/g)].map(m => m[1])
  // Game pages first, so a shared image (NoTakTo and its notes page) shows the game.
  .sort((a, b) => Number(a.endsWith('.html')) - Number(b.endsWith('.html')));
const b64 = f => readFileSync(resolve(root, f)).toString('base64');
const font = b64('public/fonts/fredoka-latin.woff2');
const logo = b64('public/images/logo-badge.webp');

const attr = (html, key) => {
  const m = new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`).exec(html);
  return m ? m[1] : '';
};

// One card per image name; the first page that uses a name decides its title and screenshot.
const cards = new Map();
for (const p of paths) {
  const file = resolve(root, 'dist' + (p.endsWith('/') ? p + 'index.html' : p));
  const html = readFileSync(file, 'utf8');
  const name = attr(html, 'og:image').split('/').pop().replace(/\.jpg$/, '');
  if (cards.has(name)) continue;
  const alt = attr(html, 'og:image:alt');
  const [title, ...rest] = alt.split(': ');
  cards.set(name, { path: p, title, tagline: rest.join(': ') });
}

const css = `
@font-face { font-family: Fredoka; src: url(data:font/woff2;base64,${font}) format('woff2'); font-weight: 300 700; }
* { box-sizing: border-box; margin: 0; }
body { width: 1200px; height: 630px; overflow: hidden; font-family: system-ui, sans-serif;
  background: radial-gradient(circle at 15% 10%, #22386e, #13234d 60%); color: #fff; position: relative; }
.brand { position: absolute; left: 64px; top: 52px; display: flex; align-items: center; gap: 18px; }
.brand img { width: 96px; height: 96px; }
.brand span { font: 600 30px Fredoka; color: #fff; }
.text { position: absolute; left: 64px; top: 190px; width: 520px; }
h1 { font: 600 76px/1.02 Fredoka; color: #f8b827; letter-spacing: -0.5px; }
p.tag { margin-top: 22px; font-size: 31px; line-height: 1.3; color: #f4f1e8; }
.foot { position: absolute; left: 64px; bottom: 44px; font-size: 24px; color: #c9d1e6; }
.foot b { color: #f08a24; font-weight: 600; }
.shot { position: absolute; left: 640px; top: 56px; width: 620px; height: 640px; border-radius: 22px;
  overflow: hidden; background: #f6f2e7; box-shadow: 0 18px 50px rgba(0,0,0,.45); border: 4px solid #f8b827; }
.shot img { width: 620px; display: block; }
.bar { position: absolute; left: 0; right: 0; bottom: 0; height: 10px; background: #f08a24; }
.site .logo { position: absolute; left: 70px; top: 75px; width: 480px; height: 480px; }
.site .text { left: 600px; top: 150px; width: 540px; }
.site h1 { font-size: 72px; }
`;

const browser = await chromium.launch();
const shotPage = await browser.newPage({ viewport: { width: 1000, height: 1400 }, deviceScaleFactor: 2 });
const cardPage = await browser.newPage({ viewport: { width: 1200, height: 630 } });
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const unesc = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

for (const [name, { path, title, tagline }] of cards) {
  let body;
  if (name === 'site') {
    body = `<div class="site"><img class="logo" src="data:image/webp;base64,${logo}" alt="">
      <div class="text"><h1>Lyman's Logic Games</h1><p class="tag">${esc(unesc(tagline))}</p></div>
      <div class="foot" style="left:600px"><b>Free to play</b> · lymanslogicgames.com</div></div>`;
  } else {
    await shotPage.goto(base + path, { waitUntil: 'networkidle' });
    await shotPage.waitForTimeout(800);
    const y = await shotPage.evaluate(() => {
      const h = document.querySelector('h1');
      return h ? h.getBoundingClientRect().top + window.scrollY : 0;
    });
    const png = await shotPage.screenshot({ clip: { x: 0, y: Math.max(0, y - 10), width: 1000, height: 1030 } });
    body = `<div class="brand"><img src="data:image/webp;base64,${logo}" alt=""><span>Lyman's Logic Games</span></div>
      <div class="text"><h1>${esc(unesc(title))}</h1><p class="tag">${esc(unesc(tagline))}</p></div>
      <div class="foot"><b>Free to play</b> · lymanslogicgames.com</div>
      <div class="shot"><img src="data:image/png;base64,${png.toString('base64')}" alt=""></div>`;
  }
  await cardPage.setContent(`<!doctype html><html><head><style>${css}</style></head><body>${body}<div class="bar"></div></body></html>`);
  await cardPage.evaluate(() => document.fonts.ready);
  await cardPage.screenshot({ path: resolve(outDir, name + '.jpg'), type: 'jpeg', quality: 86 });
  console.log('✔', name, path);
}
await browser.close();
