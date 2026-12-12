// Frieze patterns made of letters, and which moves are symmetries of them.
//
// A frieze here is a row of cells, one letter per cell at integer positions …, −1, 0, 1, 2, …,
// repeating every `period` cells. Each letter is drawn in one of four orientations, the
// Klein four-group again: 0 as is, 1 flipped left to right (v), 2 flipped top to bottom (h),
// 3 turned 180° (r). Composing two orientations is XOR of their numbers.
//
// A move sends the cell at k to the cell at k′ and changes its orientation by d. It is a symmetry
// when every letter lands exactly on a copy of itself: k′ is a whole number, the letter there is
// the same, and the two orientations differ only by one of the letter's own symmetries. This works
// for any frieze of letters, not only the seven below.

import { LETTER_CATEGORY, CATEGORIES, type Op } from '../letters/letters';

export type Orientation = 0 | 1 | 2 | 3;
const BIT: Record<Op, Orientation> = { e: 0, v: 1, h: 2, r: 3 };

export interface Motif { letter: string; o: Orientation }
export interface Frieze { id: string; name: string; spoken: string; motifs: Motif[] }

const up = (letter: string): Motif => ({ letter, o: 0 });
const flipped = (letter: string): Motif => ({ letter, o: 2 });

/** The starter friezes, in Lyman's teaching order. */
export const FRIEZES: Frieze[] = [
  { id: 'G', name: 'G G G G', spoken: 'G repeated', motifs: [up('G')] },
  { id: 'A', name: 'A A A A', spoken: 'A repeated', motifs: [up('A')] },
  { id: 'B', name: 'B B B B', spoken: 'B repeated', motifs: [up('B')] },
  { id: 'H', name: 'H H H H', spoken: 'H repeated', motifs: [up('H')] },
  { id: 'N', name: 'N N N N', spoken: 'N repeated', motifs: [up('N')] },
  { id: 'Gg', name: 'G and upside-down G', spoken: 'G alternating with G flipped upside down', motifs: [up('G'), flipped('G')] },
  { id: 'Aa', name: 'A and upside-down A', spoken: 'A alternating with A upside down', motifs: [up('A'), flipped('A')] },
];

/** The cell the mirrors and half turns are placed on or next to (the middle of the view). */
export const CENTER = 4;

export type MoveId = 'slide' | 'vOn' | 'vBetween' | 'h' | 'rOn' | 'rBetween' | 'glide';

/** The four questions a student answers about a frieze. */
export type Question = 'h' | 'v' | 'r' | 'g';

export interface Move {
  id: MoveId;
  label: string;
  /** What the move does, as a phrase after the pattern's name. */
  describe: string;
  question: Question | null;
}

export const MOVES: Move[] = [
  { id: 'slide', label: 'Slide one repeat', describe: 'slid along by one repeat', question: null },
  { id: 'vOn', label: 'Vertical mirror through a letter', describe: 'flipped in a vertical mirror through a letter', question: 'v' },
  { id: 'vBetween', label: 'Vertical mirror between letters', describe: 'flipped in a vertical mirror between two letters', question: 'v' },
  { id: 'h', label: 'Horizontal mirror', describe: 'flipped in the horizontal mirror along the middle of the strip', question: 'h' },
  { id: 'rOn', label: 'Half turn on a letter', describe: 'given a half turn about the middle of a letter', question: 'r' },
  { id: 'rBetween', label: 'Half turn between letters', describe: 'given a half turn about a point between two letters', question: 'r' },
  { id: 'glide', label: 'Glide reflection', describe: 'slid along by half a repeat and flipped top to bottom', question: 'g' },
];

export const moveInfo = (id: MoveId) => MOVES.find(m => m.id === id)!;

/** Where a move sends cell k, and how it changes the orientation there. */
export function mapCell(f: Frieze, id: MoveId, k: number): { to: number; d: Orientation } {
  const p = f.motifs.length;
  switch (id) {
    case 'slide': return { to: k + p, d: 0 };
    case 'vOn': return { to: 2 * CENTER - k, d: 1 };
    case 'vBetween': return { to: 2 * CENTER + 1 - k, d: 1 };
    case 'h': return { to: k, d: 2 };
    case 'rOn': return { to: 2 * CENTER - k, d: 3 };
    case 'rBetween': return { to: 2 * CENTER + 1 - k, d: 3 };
    case 'glide': return { to: k + p / 2, d: 2 };
  }
}

const mod = (a: number, n: number) => ((a % n) + n) % n;
export const motifAt = (f: Frieze, k: number) => f.motifs[mod(k, f.motifs.length)];

/** The orientations that leave a letter looking the same (its own symmetries). */
function stabilizer(letter: string): Orientation[] {
  const cat = CATEGORIES.find(c => c.id === LETTER_CATEGORY[letter])!;
  return cat.ops.map(op => BIT[op]);
}

/** Whether a move leaves the whole frieze looking the same. */
export function isSymmetry(f: Frieze, id: MoveId): boolean {
  // Two repeats' worth of cells is enough: the move and the pattern both repeat.
  for (let k = 0; k < 2 * f.motifs.length; k++) {
    const { to, d } = mapCell(f, id, k);
    if (!Number.isInteger(to)) return false;
    const from = motifAt(f, k);
    const there = motifAt(f, to);
    if (from.letter !== there.letter) return false;
    if (!stabilizer(from.letter).includes(((from.o ^ d ^ there.o) as Orientation))) return false;
  }
  return true;
}

export type Answers = Record<Question, boolean>;

/** The answers to the four questions: does the frieze have each kind of symmetry? */
export function answersFor(f: Frieze): Answers {
  const has = (q: Question) => MOVES.some(m => m.question === q && isSymmetry(f, m.id));
  return { h: has('h'), v: has('v'), r: has('r'), g: has('g') };
}

export const QUESTIONS: { q: Question; label: string; short: string }[] = [
  { q: 'h', label: 'A horizontal mirror?', short: 'Horizontal mirror' },
  { q: 'v', label: 'Vertical mirrors?', short: 'Vertical mirrors' },
  { q: 'r', label: 'Half turns?', short: 'Half turns' },
  { q: 'g', label: 'A glide reflection (half a repeat)?', short: 'Glide reflection' },
];

/** The seven frieze groups and the answers that pick each one out. */
export interface FriezeGroup { id: string; conway: string; iuc: string; orbifold: string; answers: Answers }

const a = (h: number, v: number, r: number, g: number): Answers => ({ h: !!h, v: !!v, r: !!r, g: !!g });

export const GROUPS: FriezeGroup[] = [
  { id: 'hop', conway: 'Hop', iuc: 'p1', orbifold: '∞∞', answers: a(0, 0, 0, 0) },
  { id: 'step', conway: 'Step', iuc: 'p11g', orbifold: '∞×', answers: a(0, 0, 0, 1) },
  { id: 'sidle', conway: 'Sidle', iuc: 'p1m1', orbifold: '*∞∞', answers: a(0, 1, 0, 0) },
  { id: 'jump', conway: 'Jump', iuc: 'p11m', orbifold: '∞*', answers: a(1, 0, 0, 0) },
  { id: 'spinning-hop', conway: 'Spinning hop', iuc: 'p2', orbifold: '22∞', answers: a(0, 0, 1, 0) },
  { id: 'spinning-sidle', conway: 'Spinning sidle', iuc: 'p2mg', orbifold: '2*∞', answers: a(0, 1, 1, 1) },
  { id: 'spinning-jump', conway: 'Spinning jump', iuc: 'p2mm', orbifold: '*22∞', answers: a(1, 1, 1, 0) },
];

const same = (x: Answers, y: Answers) => QUESTIONS.every(({ q }) => x[q] === y[q]);

/** The group a frieze belongs to, from its answers. */
export function groupOf(f: Frieze): FriezeGroup {
  const ans = answersFor(f);
  const g = GROUPS.find(gr => same(gr.answers, ans));
  if (!g) throw new Error(`No frieze group has the answers ${JSON.stringify(ans)}`);
  return g;
}

/** What to tell a student who picked the wrong group: the first question their pick gets wrong. */
export function groupHint(f: Frieze, pick: FriezeGroup): string {
  const truth = answersFor(f);
  const q = QUESTIONS.find(({ q }) => truth[q] !== pick.answers[q])!;
  const name = q.short.toLowerCase();
  return pick.answers[q.q]
    ? `Not quite: the ${pick.conway.toLowerCase()} needs a ${name.replace(/s$/, '')}. Try it on this pattern.`
    : `Not quite: this pattern has a symmetry the ${pick.conway.toLowerCase()} doesn't. Try the ${name}.`;
}

/** The sentence said after a move: the move, and whether the strip lands on itself. */
export function moveResult(f: Frieze, id: MoveId): string {
  const m = moveInfo(id);
  return isSymmetry(f, id)
    ? `The pattern ${m.describe}: every letter lands exactly on a matching letter, so it looks the same.`
    : `The pattern ${m.describe}: the letters don't land on matching letters, so it looks different.`;
}
