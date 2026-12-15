import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { writeFileSync, mkdirSync } from 'fs'
import { execSync } from 'child_process'
import { resolve, relative, sep } from 'path'
import { SITE_URL } from './src/shared/seo'
import { headTags, staticIntro } from './src/shared/seoHead'

function getGitCommit() {
  try {
    return execSync("git rev-parse HEAD").toString().trim()
  } catch {
    return "local"
  }
}

function versionPlugin() {
  return {
    name: 'version-plugin',
    apply: 'build',
    closeBundle() {
      const version = {
        build: process.env.BUILD_NUMBER || "dev",
        commit: process.env.GITHUB_SHA || getGitCommit(),
        timestamp: new Date().toISOString()
      }

      mkdirSync('dist', { recursive: true })
      writeFileSync('dist/version.json', JSON.stringify(version, null, 2))
      console.log('✔ Generated dist/version.json:', version)
    }
  }
}

/**
 * Umami analytics (https://umami.is). Paste the site ID from the Umami dashboard
 * (Settings → Websites → Edit → Website ID). It is not a secret: it appears in
 * every page's HTML. Leave it empty to build without analytics. The UMAMI_WEBSITE_ID
 * environment variable overrides it.
 */
const UMAMI_WEBSITE_ID = '923f6683-6cb7-4c49-be2b-d2b0cbc27b16'

function analyticsPlugin() {
  const id = process.env.UMAMI_WEBSITE_ID || UMAMI_WEBSITE_ID
  return {
    name: 'umami-analytics',
    apply: 'build' as const,
    transformIndexHtml() {
      if (!id) return []
      return [{
        tag: 'script',
        attrs: {
          defer: true,
          src: 'https://cloud.umami.is/script.js',
          'data-website-id': id,
          // Only count the real site, never local previews.
          'data-domains': 'lymanslogicgames.com',
          // Respect the browser's "Do Not Track" setting.
          'data-do-not-track': 'true',
        },
        injectTo: 'head' as const,
      }]
    },
  }
}

/**
 * One HTML entry per page. Add new games here (e.g. foo: resolve(__dirname, 'foo/index.html')),
 * and make them pass the checklist in ACCESSIBILITY.md. Every page listed here also goes
 * into sitemap.xml, unless it is in SITEMAP_EXCLUDE, and needs an entry in PAGES in
 * src/shared/seo.ts (search and link-preview details; seo.test.tsx checks this).
 */
const pages: Record<string, string> = {
    main: resolve(__dirname, 'index.html'),
    race: resolve(__dirname, 'race-to-21/index.html'),
    notakto: resolve(__dirname, 'notakto/index.html'),
    discussion: resolve(__dirname, 'discussion.html'),
    nim: resolve(__dirname, 'nim/index.html'),
    grundy: resolve(__dirname, 'grundy/index.html'),
    kayles: resolve(__dirname, 'kayles/index.html'),
    silver: resolve(__dirname, 'silver/index.html'),
    wythoff: resolve(__dirname, 'wythoff/index.html'),
    misere: resolve(__dirname, 'misere-nim/index.html'),
    privacy: resolve(__dirname, 'privacy/index.html'),
    about: resolve(__dirname, 'about/index.html'),
    contact: resolve(__dirname, 'contact/index.html'),
    progress: resolve(__dirname, 'progress/index.html'),
    daily: resolve(__dirname, 'daily/index.html'),
    chomp: resolve(__dirname, 'chomp/index.html'),
    sum: resolve(__dirname, 'sum/index.html'),
    accessibility: resolve(__dirname, 'accessibility/index.html'),
    computing: resolve(__dirname, 'computing/index.html'),
    collatz: resolve(__dirname, 'computing/collatz/index.html'),
    cellularAutomata: resolve(__dirname, 'computing/cellular-automata/index.html'),
    tagSystems: resolve(__dirname, 'computing/tag-systems/index.html'),
    turingMachines: resolve(__dirname, 'computing/turing-machines/index.html'),
    computingDaily: resolve(__dirname, 'computing/daily/index.html'),
    // Not linked anywhere yet, and noindex (see PAGES in src/shared/seo.ts) until it is ready.
    symmetry: resolve(__dirname, 'symmetry/index.html'),
    symmetryLetters: resolve(__dirname, 'symmetry/letters/index.html'),
    symmetryFriezes: resolve(__dirname, 'symmetry/friezes/index.html'),
    symmetryGlides: resolve(__dirname, 'symmetry/glides/index.html'),
    symmetryRestriction: resolve(__dirname, 'symmetry/restriction/index.html'),
}

/**
 * Pages kept out of sitemap.xml: progress shows only what this browser has saved, and
 * the Symmetry pages are unreleased (take them out of this list when it is linked from the site).
 */
export const SITEMAP_EXCLUDE = new Set(['progress', 'symmetry', 'symmetryLetters', 'symmetryFriezes', 'symmetryGlides', 'symmetryRestriction'])

/** The public URL of a page entry: foo/index.html → /foo/, discussion.html → /discussion.html. */
function pageUrl(file: string): string {
  const rel = relative(__dirname, file).split(sep).join('/')
  if (rel === 'index.html') return '/'
  if (rel.endsWith('/index.html')) return '/' + rel.slice(0, -'index.html'.length)
  return '/' + rel
}

/**
 * Adds each page's canonical link, link-preview tags and structured data to its <head>,
 * and a short static intro inside #root on game and lesson pages (see src/shared/seo.ts).
 */
function seoPlugin() {
  return {
    name: 'seo',
    transformIndexHtml: {
      order: 'pre' as const,
      handler(html: string, ctx: { filename: string }) {
        const path = pageUrl(ctx.filename)
        const intro = staticIntro(path, html)
        return html
          .replace('</head>', `  ${headTags(path, html)}\n  </head>`)
          .replace('<div id="root"></div>', `<div id="root">${intro}</div>`)
      },
    },
  }
}

/** Writes dist/sitemap.xml at build time from the page list, so new pages are included automatically. */
function sitemapPlugin() {
  return {
    name: 'sitemap',
    apply: 'build' as const,
    closeBundle() {
      const urls = Object.entries(pages)
        .filter(([name]) => !SITEMAP_EXCLUDE.has(name))
        .map(([, file]) => pageUrl(file))
        .sort((a, b) => (a === '/' ? -1 : b === '/' ? 1 : a.localeCompare(b)))
      const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        urls.map(u => `  <url><loc>${SITE_URL}${u}</loc></url>\n`).join('') +
        '</urlset>\n'
      mkdirSync('dist', { recursive: true })
      writeFileSync('dist/sitemap.xml', xml)
      console.log(`✔ Generated dist/sitemap.xml with ${urls.length} pages`)
    },
  }
}

export default defineConfig({
  plugins: [react(), versionPlugin(), analyticsPlugin(), seoPlugin(), sitemapPlugin()],
  build: {
    rollupOptions: {
      input: pages,
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/setupTests.ts',
  },
})
