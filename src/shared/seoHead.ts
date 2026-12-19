// Builds the search and sharing tags for a page at build time (see seoPlugin in vite.config.ts).
// Pure string functions, so they run in Node during the build and in the tests.

import { AUTHOR, PAGES, SITE_NAME, SITE_URL, STORE_HOME, WORKSHEETS, catalogEntry, withUtm } from './seo';
import { games } from '../landing/games';
import { lessons } from '../computing/lessons';

export function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Undoes the few entities used in this site's <title> and description tags. */
function unescapeHtml(s: string): string {
  return s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

/** The page's <title> and meta description, as written in its index.html. */
export function readHead(html: string): { title: string; description: string } {
  const title = /<title>([^<]*)<\/title>/.exec(html)?.[1] ?? SITE_NAME;
  const description = /<meta\s+name="description"\s+content="([^"]*)"/.exec(html)?.[1] ?? '';
  return { title: unescapeHtml(title.trim()), description: unescapeHtml(description) };
}

/** "Nim · Lyman's Logic Games" → "Nim". */
function shortTitle(title: string): string {
  return title.split(' · ')[0];
}

const person = { '@type': 'Person', '@id': `${SITE_URL}/about/#lyman`, name: AUTHOR, url: `${SITE_URL}/about/` };
const website = { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, name: SITE_NAME, url: `${SITE_URL}/` };

/** What the site's accessibility work gives every game and lesson, for structured data. */
const accessibility = {
  accessMode: ['visual', 'textual'],
  accessModeSufficient: ['visual', 'textual'],
  accessibilityFeature: ['structuralNavigation', 'highContrastDisplay', 'displayTransformability', 'readingOrder'],
  accessibilityControl: ['fullKeyboardControl', 'fullMouseControl', 'fullTouchControl'],
  accessibilityHazard: 'none',
};

/** schema.org JSON-LD for a page. */
export function structuredData(path: string, title: string, description: string): object[] {
  const seo = PAGES[path];
  const url = SITE_URL + path;
  const image = seo ? SITE_URL + seo.image : undefined;
  const name = catalogEntry(path)?.title ?? shortTitle(title);
  const crumbs = (trail: [string, string][]) => ({
    '@type': 'BreadcrumbList',
    itemListElement: trail.map(([n, p], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE_URL + p })),
  });

  switch (seo?.kind) {
    case 'home':
      return [
        { ...website, description, publisher: { '@id': person['@id'] }, inLanguage: 'en' },
        { ...person, sameAs: [STORE_HOME], jobTitle: 'Teacher, Mathematics of Games' },
      ];
    case 'game':
    case 'lesson': {
      const worksheets = WORKSHEETS[path.split('/').filter(Boolean)[0]] ?? [];
      const trail: [string, string][] = seo.kind === 'game'
        ? [['Games', '/'], [name, path]]
        : [['Computing in the Small', '/computing/'], [name, path]];
      return [
        {
          '@type': seo.kind === 'game' ? ['LearningResource', 'Game'] : 'LearningResource',
          name, description, url, image,
          inLanguage: 'en',
          isAccessibleForFree: true,
          learningResourceType: seo.kind === 'game' ? 'Interactive game' : 'Interactive explorer',
          educationalLevel: 'Grades 5–10',
          educationalUse: 'Math enrichment',
          audience: { '@type': 'EducationalAudience', educationalRole: ['student', 'teacher'] },
          teaches: seo.teaches,
          about: seo.about?.map(t => ({ '@type': 'Thing', name: t })),
          author: { '@id': person['@id'] },
          isPartOf: { '@id': website['@id'] },
          ...(worksheets.length ? { subjectOf: worksheets.map(w => ({ '@type': 'CreativeWork', name: w.title, url: w.url })) } : {}),
          ...accessibility,
        },
        crumbs(trail),
      ];
    }
    case 'about':
      return [{ '@type': 'AboutPage', name: title, description, url, mainEntity: { ...person, sameAs: [STORE_HOME] }, isPartOf: { '@id': website['@id'] } }];
    case 'contact':
      return [{ '@type': 'ContactPage', name: title, description, url, isPartOf: { '@id': website['@id'] } }];
    default:
      return [{ '@type': 'WebPage', name: title, description, url, isPartOf: { '@id': website['@id'] } }];
  }
}

/** The <head> tags: canonical link, Open Graph and Twitter preview tags, and JSON-LD. */
export function headTags(path: string, html: string): string {
  const { title, description } = readHead(html);
  const seo = PAGES[path];
  const url = SITE_URL + path;
  const image = SITE_URL + (seo?.image ?? '/images/og/site.jpg');
  const imageAlt = `${shortTitle(title)}: ${seo?.tagline ?? SITE_NAME}`;
  const meta = (attr: 'property' | 'name', key: string, value: string) =>
    `<meta ${attr}="${key}" content="${escapeHtml(value)}" />`;
  const graph = { '@context': 'https://schema.org', '@graph': structuredData(path, title, description) };
  // "<" is escaped so no text in the data can close the script element.
  const json = JSON.stringify(graph).replace(/</g, '\\u003c');
  return [
    seo?.noindex ? '<meta name="robots" content="noindex, nofollow" />' : `<link rel="canonical" href="${url}" />`,
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', SITE_NAME),
    meta('property', 'og:title', title),
    meta('property', 'og:description', description),
    meta('property', 'og:url', url),
    meta('property', 'og:image', image),
    meta('property', 'og:image:width', '1200'),
    meta('property', 'og:image:height', '630'),
    meta('property', 'og:image:alt', imageAlt),
    meta('property', 'og:locale', 'en_US'),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', description),
    meta('name', 'twitter:image', image),
    meta('name', 'twitter:image:alt', imageAlt),
    `<script type="application/ld+json">${json}</script>`,
  ].join('\n    ');
}

/**
 * A short plain-HTML introduction placed inside #root on game and lesson pages, so search
 * engines and link previewers that don't run JavaScript still find what the page is about.
 * React replaces it as soon as the page starts.
 */
export function staticIntro(path: string, html: string): string {
  const seo = PAGES[path];
  if (!seo || seo.noindex) return '';
  if (seo.kind !== 'game' && seo.kind !== 'lesson') return pageIntro(path, html);
  const { title, description } = readHead(html);
  const entry = catalogEntry(path);
  const name = entry?.title ?? shortTitle(title);
  const worksheets = WORKSHEETS[path.split('/').filter(Boolean)[0]] ?? [];
  const page = path.split('/').filter(Boolean).join('-');
  const parts = [
    `<h1>${escapeHtml(name)}</h1>`,
    `<p>${escapeHtml(entry?.description ?? description)}</p>`,
    seo.teaches ? `<p><strong>What you'll learn:</strong> ${escapeHtml(seo.teaches)}</p>` : '',
    seo.kind === 'game'
      ? '<p>Free to play in your browser against the computer, with hints, keyboard controls and screen-reader support. No sign-up.</p>'
      : '<p>A free interactive explorer that runs in your browser. No sign-up.</p>',
    worksheets.length
      ? `<p>Teaching with it? Classroom packet${worksheets.length > 1 ? 's' : ''} on Teachers Pay Teachers: ${worksheets
        .map(w => `<a href="${escapeHtml(withUtm(w.url, page))}">${escapeHtml(w.title)}</a>`).join(' and ')}.</p>`
      : '',
    seo.kind === 'game'
      ? `<p><a href="/">More games at ${escapeHtml(SITE_NAME)}</a></p>`
      : '<p><a href="/computing/">More lessons in Computing in the Small</a></p>',
  ];
  return `<div class="page seo-intro"><main>${parts.filter(Boolean).join('')}</main></div>`;
}

/**
 * A short static intro for the home page, the Computing hub and the other indexable pages
 * (About, Contact, Accessibility, Privacy). Without it their HTML before JavaScript runs is
 * the same empty shell, and search engines can treat them as copies of one another.
 */
function pageIntro(path: string, html: string): string {
  // discussion.html already has its own text, and noindex pages such as /progress/ need none.
  if (!html.includes('<div id="root"></div>') || /<meta\s+name="robots"[^>]*noindex/.test(html)) return '';
  const { title, description } = readHead(html);
  const name = path === '/' ? SITE_NAME : shortTitle(title);
  const list = (items: { title: string; href: string }[]) =>
    `<ul>${items.map(i => `<li><a href="${escapeHtml(i.href)}">${escapeHtml(i.title)}</a></li>`).join('')}</ul>`;
  const parts = [
    `<h1>${escapeHtml(name)}</h1>`,
    description ? `<p>${escapeHtml(description)}</p>` : '',
    path === '/' ? `<h2>Games</h2>${list(games)}<h2>Computing in the Small</h2>${list(lessons)}` : '',
    path === '/computing/' ? list(lessons) : '',
    path !== '/' ? `<p><a href="/">${escapeHtml(SITE_NAME)}: free math strategy games and logic puzzles</a></p>` : '',
  ];
  return `<div class="page seo-intro"><main>${parts.filter(Boolean).join('')}</main></div>`;
}
