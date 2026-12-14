import { describe, it, expect } from 'vitest'
import { render, cleanup } from '@testing-library/react'
import axe from 'axe-core'
import { PAGES, WORKSHEETS } from './seo'
import { headTags, staticIntro } from './seoHead'
import SiteFooter from './SiteFooter'

import config from '../../vite.config.ts?raw'

/** The HTML pages and preview images in the repository, by path from its root. */
const htmlFiles = import.meta.glob<string>(['/index.html', '/*/index.html', '/computing/*/index.html', '/symmetry/*/index.html', '/discussion.html'], {
  query: '?raw', import: 'default', eager: true,
})
const images = new Set(Object.keys(import.meta.glob('/public/images/og/*.jpg', { query: '?url' })))
const readPage = (file: string) => htmlFiles['/' + file]
/** Every HTML entry registered in vite.config.ts, as [URL path, file]. */
const entries = [...config.matchAll(/resolve\(__dirname, '([^']+\.html)'\)/g)].map(m => {
  const file = m[1]
  const path = file === 'index.html' ? '/' : file.endsWith('/index.html') ? '/' + file.slice(0, -'index.html'.length) : '/' + file
  return [path, file] as const
}).filter(([, file]) => readPage(file) !== undefined) // skips the example in a comment

describe('search and sharing tags', () => {
  it('finds the pages', () => {
    expect(entries.length).toBeGreaterThanOrEqual(20)
  })

  it.each(entries)('%s has an entry, a description, and a preview image', (path, file) => {
    expect(PAGES[path], `add ${path} to PAGES in src/shared/seo.ts`).toBeDefined()
    const html = readPage(file)
    expect(html).toMatch(/<meta name="description" content="[^"]{40,}"/)
    expect(images.has('/public' + PAGES[path].image), `run scripts/og-images.mjs for ${path}`).toBe(true)
  })

  it.each(entries)('%s gets a canonical link, preview tags and valid structured data', (path, file) => {
    const tags = headTags(path, readPage(file))
    if (PAGES[path].noindex) expect(tags).toContain('<meta name="robots" content="noindex, nofollow" />')
    else expect(tags).toContain(`<link rel="canonical" href="https://lymanslogicgames.com${path}" />`)
    expect(tags).toContain('<meta property="og:image" content="https://lymanslogicgames.com/images/og/')
    expect(tags).toContain('<meta name="twitter:card" content="summary_large_image" />')
    const json = /<script type="application\/ld\+json">(.*)<\/script>/.exec(tags)![1]
    expect(JSON.parse(json)['@graph'].length).toBeGreaterThan(0)
  })

  it('gives every game page a static intro that passes axe', async () => {
    const games = Object.entries(PAGES).filter(([, p]) => p.kind === 'game')
    for (const [path] of games) {
      const file = entries.find(([p]) => p === path)![1]
      const intro = staticIntro(path, readPage(file))
      expect(intro).toContain('<h1>')
      document.body.innerHTML = `<div id="root">${intro}</div>`
      const results = await axe.run(document.body, { rules: { region: { enabled: false } } })
      expect(results.violations.map(v => v.id), path).toEqual([])
    }
    document.body.innerHTML = ''
  })

  it('gives the other indexable pages an accessible intro, so their HTML is not one empty shell', async () => {
    for (const path of ['/', '/computing/', '/about/', '/contact/', '/accessibility/', '/privacy/']) {
      const file = entries.find(([p]) => p === path)![1]
      const intro = staticIntro(path, readPage(file))
      expect(intro, path).toContain('<h1>')
      document.body.innerHTML = `<div id="root">${intro}</div>`
      const results = await axe.run(document.body, { rules: { region: { enabled: false } } })
      expect(results.violations.map(v => v.id), path).toEqual([])
    }
    document.body.innerHTML = ''
  })

  it('leaves unreleased pages and discussion.html without an intro', () => {
    expect(staticIntro('/symmetry/', readPage('symmetry/index.html'))).toBe('')
    expect(staticIntro('/progress/', readPage('progress/index.html'))).toBe('')
    expect(staticIntro('/discussion.html', readPage('discussion.html'))).toBe('')
  })
})

describe('worksheet links', () => {
  it('links each game page footer to its packets on TpT', () => {
    window.history.pushState({}, '', '/wythoff/')
    render(<SiteFooter />)
    const links = [...document.querySelectorAll('a[data-umami-event-location="game-page-packet:wythoff"]')]
    expect(links).toHaveLength(WORKSHEETS.wythoff.length)
    expect(links.every(a => a.getAttribute('href')!.includes('utm_campaign=wythoff'))).toBe(true)
    cleanup()
    window.history.pushState({}, '', '/')
  })
})

/** Source files that could link to a page: every .ts and .tsx under src except tests. */
const sources = import.meta.glob<string>(['/src/**/*.{ts,tsx}', '!/src/**/*.test.{ts,tsx}'], {
  query: '?raw', import: 'default', eager: true,
})

describe('unreleased pages', () => {
  const hidden = Object.entries(PAGES).filter(([, p]) => p.noindex).map(([path]) => path)

  it.each(hidden)('%s is left out of the sitemap', path => {
    const name = /^\s*(\w+): resolve\(__dirname, '([^']+)'\)/gm
    const entry = [...config.matchAll(name)].find(m => m[2] === path.slice(1) + 'index.html')
    expect(entry, `add ${path} to pages in vite.config.ts`).toBeDefined()
    expect(config).toMatch(new RegExp(`SITEMAP_EXCLUDE = new Set\\([^)]*'${entry![1]}'`))
  })

  it.each(hidden)('%s is not linked from any other page', path => {
    const dir = '/src/' + path.split('/').filter(Boolean)[0] + '/'
    const linking = Object.keys(sources)
      .filter(f => !f.startsWith(dir) && f !== '/src/shared/seo.ts')
      .filter(f => sources[f].includes(`'${path}'`) || sources[f].includes(`"${path}"`))
    expect(linking).toEqual([])
  })
})
