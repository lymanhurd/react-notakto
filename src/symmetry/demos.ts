// The demos of the Symmetry course, shown as cards on the /symmetry/ landing page.
// To add one: add an entry here, plus a `symmetry/<name>/index.html` entry point registered in
// vite.config.ts, and a noindex entry in PAGES in src/shared/seo.ts until the course is released.

export interface DemoEntry {
  title: string;
  href: string;
  description: string;
  tags?: string[];
  isNew?: boolean;
}

export const demos: DemoEntry[] = [
  {
    title: 'Letter Symmetries',
    href: '/symmetry/letters/',
    description:
      'Flip a capital letter in a mirror or give it a half turn. Does it still look the same? Sort the alphabet into the five groups of symmetries a letter can have.',
    tags: ['Interactive demo'],
    isNew: true,
  },
  {
    title: 'Frieze Patterns',
    href: '/symmetry/friezes/',
    description:
      'Slide, flip and turn a strip of one letter repeated forever. Find which moves leave it looking the same, then name its group.',
    tags: ['Interactive demo'],
    isNew: true,
  },
  {
    title: 'Frieze Patterns II: Glide Reflections',
    href: '/symmetry/glides/',
    description:
      'Flip a strip top to bottom, then slide it half a repeat. When the flip alone fails but the glide works, it is a new symmetry. Name all seven frieze groups.',
    tags: ['Interactive demo'],
    isNew: true,
  },
  {
    title: 'The Crystallographic Restriction',
    href: '/symmetry/restriction/',
    description:
      'Why can a wallpaper pattern have 2-, 3-, 4- and 6-fold turns but never 5-fold? Swing four points of a lattice and watch which angles land.',
    tags: ['Interactive demo'],
    isNew: true,
  },
];
