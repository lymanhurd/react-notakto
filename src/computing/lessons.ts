// The lessons of Computing in the Small, shown on the /computing/ landing page.
// To add a lesson: add an entry here, plus a `computing/<name>/index.html` entry point
// (registered in vite.config.ts) that mounts it.

export interface LessonEntry {
  /** Short name shown as the card title. */
  title: string;
  /** Path the card links to (served from dist/<path>/index.html). */
  href: string;
  /** One or two sentences describing the lesson. */
  description: string;
  /** Optional small tags. */
  tags?: string[];
  /** Show a "New" ribbon on the card. */
  isNew?: boolean;
}

export const lessons: LessonEntry[] = [
  {
    title: 'Cellular Automata',
    href: '/computing/cellular-automata/',
    description:
      'A row of cells, each on or off, and one simple rule for what comes next. Watch tiny rules grow into triangles, chaos, and even a working computer.',
    tags: ['Interactive explorer'],
    isNew: true,
  },
];
