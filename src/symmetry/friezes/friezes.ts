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
  { id: 'Ff', name: 'F and upside-down F', spoken: 'F alternating with F flipped upside down', motifs: [up('F'), flipped('F')] },
  { id: 'Aa', name: 'A and upside-down A', spoken: 'A alternating with A upside down', motifs: [up('A'), flipped('A')] },
];

/**
 * A move. Vertical mirrors and half turns also have a place along the strip, `at`, measured in
 * cells: a whole number is the middle of a letter, and a number ending in .5 is the gap between
 * two letters.
 */
export type Move =
  | { kind: 'slide' }
  | { kind: 'v'; at: number }
  | { kind: 'h' }
  | { kind: 'r'; at: number }
  | { kind: 'glide' };

export type MoveKind = Move['kind'];

/** The four questions a student answers about a frieze. */
export type Question = 'h' | 'v' | 'r' | 'g';

/** The buttons, in order. Vertical mirror and half turn then ask where on the strip. */
export const MOVE_KINDS: { kind: MoveKind; label: string; question: Question | null; placed: boolean }[] = [
  { kind: 'slide', label: 'Slide one repeat', question: null, placed: false },
  { kind: 'v', label: 'Vertical mirror', question: 'v', placed: true },
  { kind: 'h', label: 'Horizontal mirror', question: 'h', placed: false },
  { kind: 'r', label: 'Half turn', question: 'r', placed: true },
  { kind: 'glide', label: 'Glide reflection', question: 'g', placed: false },
];

/** "the middle of a letter" or "the gap between two letters", for a place on the strip. */
export const placeWords = (at: number) => (Number.isInteger(at) ? 'through the middle of a letter' : 'between two letters');

/** What a move does, as a phrase after "The pattern". */
export function describeMove(m: Move): string {
  switch (m.kind) {
    case 'slide': return 'slid along by one repeat';
    case 'v': return `flipped in a vertical mirror ${placeWords(m.at)}`;
    case 'h': return 'flipped in the horizontal mirror along the middle of the strip';
    case 'r': return `given a half turn about a point ${Number.isInteger(m.at) ? 'in the middle of a letter' : 'between two letters'}`;
    case 'glide': return 'flipped top to bottom and then slid along by half a repeat';
  }
}

/** Where a move sends cell k, and how it changes the orientation there. */
export function mapCell(f: Frieze, m: Move, k: number): { to: number; d: Orientation } {
  const p = f.motifs.length;
  switch (m.kind) {
    case 'slide': return { to: k + p, d: 0 };
    case 'v': return { to: 2 * m.at - k, d: 1 };
    case 'h': return { to: k, d: 2 };
    case 'r': return { to: 2 * m.at - k, d: 3 };
    case 'glide': return { to: k + p / 2, d: 2 };
  }
}

/**
 * The different kinds of place for a mirror or centre. Places half a repeat apart act the same:
 * a mirror (or half turn) followed by a slide of one repeat is the mirror (or half turn) half a
 * repeat along. So a frieze with period p has p kinds of place: one for a single repeated letter
 * (any mirror decides the question), two for a pair of letters (through a letter, or between two).
 */
export function placeClass(f: Frieze, at: number): number {
  const p = f.motifs.length;
  return mod(Math.round(at * 2), p);
}

const mod = (a: number, n: number) => ((a % n) + n) % n;
export const motifAt = (f: Frieze, k: number) => f.motifs[mod(k, f.motifs.length)];

/** The orientations that leave a letter looking the same (its own symmetries). */
function stabilizer(letter: string): Orientation[] {
  const cat = CATEGORIES.find(c => c.id === LETTER_CATEGORY[letter])!;
  return cat.ops.map(op => BIT[op]);
}

/** Whether a move leaves the whole frieze looking the same. */
export function isSymmetry(f: Frieze, m: Move): boolean {
  // Two repeats' worth of cells is enough: the move and the pattern both repeat.
  for (let k = 0; k < 2 * f.motifs.length; k++) {
    const { to, d } = mapCell(f, m, k);
    if (!Number.isInteger(to)) return false;
    const from = motifAt(f, k);
    const there = motifAt(f, to);
    if (from.letter !== there.letter) return false;
    if (!stabilizer(from.letter).includes(((from.o ^ d ^ there.o) as Orientation))) return false;
  }
  return true;
}

/** Every different move of each kind: one of each simple move, and a mirror or centre at each kind of place. */
export function allMoves(f: Frieze): Move[] {
  const places = Array.from({ length: f.motifs.length }, (_, i) => i / 2);
  return [
    { kind: 'slide' },
    ...places.map(at => ({ kind: 'v', at }) as Move),
    { kind: 'h' },
    ...places.map(at => ({ kind: 'r', at }) as Move),
    { kind: 'glide' },
  ];
}

const questionOf = (m: Move): Question | null => MOVE_KINDS.find(k => k.kind === m.kind)!.question;

export type Answers = Record<Question, boolean>;

/** The answers to the four questions: does the frieze have each kind of symmetry? */
export function answersFor(f: Frieze): Answers {
  const has = (q: Question) => allMoves(f).some(m => questionOf(m) === q && isSymmetry(f, m));
  return { h: has('h'), v: has('v'), r: has('r'), g: has('g') };
}

/** A key for a move that is the same for moves that act the same, for remembering what was tried. */
export function moveKey(f: Frieze, m: Move): string {
  return m.kind === 'v' || m.kind === 'r' ? `${m.kind}${placeClass(f, m.at)}` : m.kind;
}

export type Finding = 'yes' | 'no' | 'unknown';

/** For a question about a mirror or centre: how many of its kinds of place have been tried so far. */
export function placesTried(f: Frieze, q: Question, tried: Set<string>): { tried: number; total: number } {
  const moves = allMoves(f).filter(m => questionOf(m) === q);
  return { tried: moves.filter(m => tried.has(moveKey(f, m))).length, total: moves.length };
}

/** What the moves tried so far show about one question. */
export function findingFor(f: Frieze, q: Question, tried: Set<string>): Finding {
  const moves = allMoves(f).filter(m => questionOf(m) === q);
  if (moves.some(m => tried.has(moveKey(f, m)) && isSymmetry(f, m))) return 'yes';
  return moves.every(m => tried.has(moveKey(f, m))) ? 'no' : 'unknown';
}

export const QUESTIONS: { q: Question; label: string; short: string }[] = [
  { q: 'h', label: 'A horizontal mirror?', short: 'Horizontal mirror' },
  { q: 'v', label: 'Vertical mirrors?', short: 'Vertical mirrors' },
  { q: 'r', label: 'Half turns?', short: 'Half turns' },
  { q: 'g', label: 'A glide reflection (flip, then slide half a repeat)?', short: 'Glide reflection' },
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
export function groupHint(f: Frieze, pick: FriezeGroup, questions = QUESTIONS): string {
  const truth = answersFor(f);
  const q = questions.find(({ q }) => truth[q] !== pick.answers[q])!;
  const name = q.short.toLowerCase();
  return pick.answers[q.q]
    ? `Not quite: the ${pick.conway.toLowerCase()} needs a ${name.replace(/s$/, '')}. Try it on this pattern.`
    : `Not quite: this pattern has a symmetry the ${pick.conway.toLowerCase()} doesn't. Try the ${name}.`;
}

/** The sentence said after a move: the move, and whether the strip lands on itself. */
export function moveResult(f: Frieze, m: Move): string {
  const said = isSymmetry(f, m)
    ? `The pattern ${describeMove(m)}: every letter lands exactly on a matching letter, so it looks the same.`
    : `The pattern ${describeMove(m)}: the letters don't land on matching letters, so it looks different.`;
  if (m.kind === 'glide' && isSymmetry(f, m) && !isSymmetry(f, { kind: 'h' })) {
    return `${said} The flip on its own does not work here, so this glide is a new symmetry.`;
  }
  return said;
}

/** Whether a group is still possible given what has been found so far. */
export function stillPossible(g: FriezeGroup, findings: Partial<Record<Question, Finding>>, questions = QUESTIONS): boolean {
  return questions.every(({ q }) => findings[q] === 'unknown' || (findings[q] === 'yes') === g.answers[q]);
}

/**
 * One frieze module: its strips, the moves offered, the questions asked and the groups to pick from.
 * Part 1 leaves out glide reflections, so every strip is one letter repeated and has exactly that
 * letter's own symmetries; part 2 adds glides and the two strips that need them.
 */
export interface FriezeLevel {
  friezes: Frieze[];
  moves: typeof MOVE_KINDS;
  questions: typeof QUESTIONS;
  groups: FriezeGroup[];
}

const pickFriezes = (ids: string[]) => ids.map(id => FRIEZES.find(f => f.id === id)!);
const pickGroups = (ids: string[]) => ids.map(id => GROUPS.find(g => g.id === id)!);

export const PART_ONE: FriezeLevel = {
  friezes: pickFriezes(['G', 'A', 'B', 'N', 'H']),
  moves: MOVE_KINDS.filter(m => m.kind !== 'glide'),
  questions: QUESTIONS.filter(q => q.q !== 'g'),
  groups: pickGroups(['hop', 'sidle', 'jump', 'spinning-hop', 'spinning-jump']),
};

export const PART_TWO: FriezeLevel = {
  friezes: pickFriezes(['Ff', 'Aa', 'G', 'A', 'B', 'N', 'H']),
  moves: MOVE_KINDS,
  questions: QUESTIONS,
  groups: GROUPS,
};
