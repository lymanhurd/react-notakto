/** The six weeks of the Symmetry course (MIT ESP Cascade 2026), in teaching order. */
export interface Week {
  title: string;
  summary: string;
  topics: string[];
}

export const WEEKS: Week[] = [
  {
    title: 'What are symmetries?',
    summary: 'Symmetry in nature and in art, and the question behind the whole course: what can you do to a pattern that leaves it looking the same?',
    topics: [
      'Bilateral, radial and crystal symmetry in living things and minerals',
      'Chinese lattice windows, Roman floor mosaics, Islamic star patterns and patchwork quilts',
      'The three regular tilings: triangles, squares and hexagons',
      'Sorting the capital letters, and a stack of pattern cards, by their symmetries',
    ],
  },
  {
    title: 'Finite patterns',
    summary: 'The symmetries of a pattern that stays in one place, like a letter, a flower or a snowflake, and the arithmetic of combining them.',
    topics: [
      'The identity, rotations and reflections',
      'Cyclic groups Cₙ and clock arithmetic',
      'Dihedral groups Dₙ and their Cayley tables',
      'Kaleidoscopes: how many mirrors make the picture?',
      "Leonardo's theorem: a bounded figure's symmetries are always a Cₙ or a Dₙ",
    ],
  },
  {
    title: 'Frieze patterns',
    summary: 'Patterns that repeat forever along a strip, and why there are exactly seven kinds.',
    topics: [
      'What makes a group, and the Klein four-group of a playing card',
      'The integers under addition: a group with infinitely many elements',
      'Translations, and the glide reflection: a reflection and a slide together',
      "The seven frieze groups, by their crystallographers' names and John Conway's",
    ],
  },
  {
    title: 'From friezes to wallpaper',
    summary: 'A new way to name a pattern, then stacking strips to fill the plane.',
    topics: [
      'Why there are exactly seven friezes',
      "Thurston's orbifold and Conway's signatures: name a pattern by what is left when you fold it up",
      'Stacking a frieze straight, as bricks or slanted, and with every other row flipped',
      'The wallpaper groups whose turns are at most half turns',
    ],
  },
  {
    title: 'Turns of every order',
    summary: 'Every pattern that repeats in two directions belongs to one of exactly 17 groups.',
    topics: [
      'The crystallographic restriction: only 2-, 3-, 4- and 6-fold turns can repeat',
      'The wallpaper groups with 3-, 4- and 6-fold turns',
      "Conway's magic theorem: every pattern's features cost exactly $2",
    ],
  },
  {
    title: 'Tilings that never repeat',
    summary: 'Periodic, nonperiodic and aperiodic tilings, from rep-tiles to the hat.',
    topics: [
      'Rep-tiles: the L-tromino and Gosper\'s island, made of smaller copies of themselves',
      'Why the L-tromino tiling built this way never repeats',
      "Penrose's kites and darts and his rhombs",
      'The hat and the spectre (2023): a single tile that can only tile without repeating',
    ],
  },
];

/** The seven frieze groups: Conway's names, the IUC (crystallographers') symbols, and what each has. */
export const FRIEZES: { conway: string; iuc: string; orbifold: string; letters: string; spoken: string; symmetries: string }[] = [
  { conway: 'Hop', iuc: 'p1', orbifold: '∞∞', letters: 'G G G G G', spoken: 'G repeated', symmetries: 'Nothing else' },
  { conway: 'Step', iuc: 'p11g', orbifold: '∞×', letters: 'b p b p b', spoken: 'b and p alternating', symmetries: 'A glide reflection' },
  { conway: 'Sidle', iuc: 'p1m1', orbifold: '*∞∞', letters: 'A A A A A', spoken: 'A repeated', symmetries: 'Mirrors across the strip' },
  { conway: 'Jump', iuc: 'p11m', orbifold: '∞*', letters: 'B B B B B', spoken: 'B repeated', symmetries: 'A mirror along the strip' },
  { conway: 'Spinning hop', iuc: 'p2', orbifold: '22∞', letters: 'S S S S S', spoken: 'S repeated', symmetries: 'Half turns' },
  { conway: 'Spinning sidle', iuc: 'p2mg', orbifold: '2*∞', letters: 'V Λ V Λ V', spoken: 'V and upside-down V alternating', symmetries: 'Mirrors across the strip, half turns and a glide reflection' },
  { conway: 'Spinning jump', iuc: 'p2mm', orbifold: '*22∞', letters: 'H H H H H', spoken: 'H repeated', symmetries: 'Mirrors across and along the strip, and half turns' },
];
