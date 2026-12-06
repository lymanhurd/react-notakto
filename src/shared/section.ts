import type { Course } from './CourseSwitch';

/**
 * Which half of the site a page belongs to: the games (The Mathematics of Games)
 * or Computing in the Small. Shared pages (About, Contact, Privacy, Accessibility)
 * belong to neither, so links to them carry ?from=computing and the page's back
 * link returns to the section the visitor came from.
 */
export type Section = Course;

/** The section a path belongs to: everything under /computing/ is Computing in the Small. */
export function sectionOfPath(path: string = window.location.pathname): Section {
  return path === '/computing' || path.startsWith('/computing/') ? 'computing' : 'games';
}

/** A link to a shared page that remembers the section it was followed from. */
export function withFrom(href: string, section: Section): string {
  return section === 'computing' ? `${href}?from=computing` : href;
}

/**
 * The section a shared page was opened from: ?from=computing, or failing that a
 * referrer on this site under /computing/. Anything else counts as the games.
 */
export function sectionFromVisit(
  search: string = window.location.search,
  referrer: string = document.referrer,
  origin: string = window.location.origin,
): Section {
  const from = new URLSearchParams(search).get('from');
  if (from === 'computing' || from === 'games') return from;
  try {
    const ref = new URL(referrer);
    if (ref.origin === origin) return sectionOfPath(ref.pathname);
  } catch {
    // No referrer, or not a URL.
  }
  return 'games';
}

/** Where a shared page's back link goes, and what it says. */
export const SECTION_HOME: Record<Section, { href: string; label: string }> = {
  games: { href: '/', label: "Lyman's Logic Games" },
  computing: { href: '/computing/', label: 'Computing in the Small' },
};

/**
 * The section the current page belongs to, for links in the footer: its path,
 * or on a shared page the ?from it was opened with (so About → Privacy keeps it).
 */
export function currentSection(): Section {
  if (sectionOfPath() === 'computing') return 'computing';
  return new URLSearchParams(window.location.search).get('from') === 'computing' ? 'computing' : 'games';
}
