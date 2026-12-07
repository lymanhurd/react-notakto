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
    title: 'The Collatz Problem',
    href: '/computing/collatz/',
    description:
      'Halve an even number; triple an odd one and add 1. Repeat. Does every start reach 1? Nobody knows. Follow the paths, chart them, and find the loops hiding among the negative numbers.',
    tags: ['Interactive explorer'],
    isNew: true,
  },
  {
    title: 'Tag Systems',
    href: '/computing/tag-systems/',
    description:
      "Cross off the front of a word, add a bit to the end, repeat. Run Post's century-old unsolved puzzle, a tag system that computes 3N+1, or invent your own.",
    tags: ['Interactive explorer'],
    isNew: true,
  },
  {
    title: 'Cellular Automata',
    href: '/computing/cellular-automata/',
    description:
      'A row of cells, each on or off, and one simple rule for what comes next. Watch tiny rules grow into triangles, chaos, and even a working computer.',
    tags: ['Interactive explorer'],
    isNew: true,
  },
  {
    title: 'Turing Machines and Busy Beavers',
    href: '/computing/turing-machines/',
    description:
      'A head on a tape of 0s and 1s, and a small table of rules. How many 1s can a machine with n states write before it halts? Run the record holders, including one that takes 47 million steps.',
    tags: ['Interactive explorer'],
    isNew: true,
  },
];
