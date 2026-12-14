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

import { LETTER_CATEGORY, LETTER_PATHS, CATEGORIES, type Op } from '../letters/letters';
import { ORNAMENTS } from './ornaments';

export type Orientation = 0 | 1 | 2 | 3;
const BIT: Record<Op, Orientation> = { e: 0, v: 1, h: 2, r: 3 };

export interface Motif { letter: string; o: Orientation }
export interface Frieze {
  id: string; name: string; spoken: string; motifs: Motif[];
  /** What one cell holds, for sentences like "through the middle of a letter". Letters unless said. */
  unit?: 'letter' | 'shape';
}

/** The word for what one cell of a frieze holds. */
export const unitOf = (f: Frieze) => f.unit ?? 'letter';

const up = (letter: string): Motif => ({ letter, o: 0 });
const backwards = (letter: string): Motif => ({ letter, o: 1 });
const flipped = (letter: string): Motif => ({ letter, o: 2 });
const turned = (letter: string): Motif => ({ letter, o: 3 });

/** The starter friezes, in Lyman's teaching order. */
export const FRIEZES: Frieze[] = [
  { id: 'G', name: 'G G G G', spoken: 'G repeated', motifs: [up('G')] },
  { id: 'A', name: 'A A A A', spoken: 'A repeated', motifs: [up('A')] },
  { id: 'B', name: 'B B B B', spoken: 'B repeated', motifs: [up('B')] },
  { id: 'H', name: 'H H H H', spoken: 'H repeated', motifs: [up('H')] },
  { id: 'N', name: 'N N N N', spoken: 'N repeated', motifs: [up('N')] },
  { id: 'Ff', name: 'F and upside-down F', spoken: 'F alternating with F flipped upside down', motifs: [up('F'), flipped('F')] },
  { id: 'Aa', name: 'A and upside-down A', spoken: 'A alternating with A upside down', motifs: [up('A'), flipped('A')] },

  // Greek borders, built from the tiles in ornaments.ts. Part 1: no glides.
  { id: 'o-wave', name: 'Running wave', spoken: 'a running wave: breaking waves, all curling the same way', motifs: [up('wave')], unit: 'shape' },
  { id: 'o-key', name: 'Square spirals', spoken: 'a row of square spirals, all the same', motifs: [up('key')], unit: 'shape' },
  { id: 'o-egg', name: 'Egg and dart', spoken: 'egg and dart: eggs in their shells alternating with arrows pointing down', motifs: [up('egg'), up('dart')], unit: 'shape' },
  { id: 'o-anthemion', name: 'Palmette and lotus', spoken: 'an anthemion: fan-shaped palmettes alternating with lotus flowers', motifs: [up('palmette'), up('lotus')], unit: 'shape' },
  { id: 'o-laurel', name: 'Laurel', spoken: 'a laurel band: a stem with pairs of leaves above and below, all leaning the same way', motifs: [up('laurel')], unit: 'shape' },
  { id: 'o-volute', name: 'Volutes', spoken: 'a stem with pairs of curls, one above and one below, all curling the same way', motifs: [up('volute')], unit: 'shape' },
  { id: 'o-sspiral', name: 'Double spirals', spoken: 'a row of S-shaped double spirals', motifs: [up('sSpiral')], unit: 'shape' },
  { id: 'o-keyturn', name: 'Turning spirals', spoken: 'square spirals, every other one turned half a turn', motifs: [up('key'), turned('key')], unit: 'shape' },
  { id: 'o-bead', name: 'Bead and reel', spoken: 'bead and reel: long beads alternating with pairs of thin discs on a string', motifs: [up('oval'), up('reel')], unit: 'shape' },
  { id: 'o-ring', name: 'Rings and crosses', spoken: 'a chain of rings, each with a cross inside', motifs: [up('ring')], unit: 'shape' },
  // Part 2: borders with glide reflections.
  { id: 'o-olive', name: 'Olive branch', spoken: 'an olive branch: a stem with leaves on alternate sides, all leaning the same way', motifs: [up('leaf'), flipped('leaf')], unit: 'shape' },
  { id: 'o-keyflip', name: 'Flipping spirals', spoken: 'square spirals, every other one flipped upside down', motifs: [up('key'), flipped('key')], unit: 'shape' },
  { id: 'o-sine', name: 'Wave line', spoken: 'a smooth wave rising and falling along the strip', motifs: [up('crest'), flipped('crest')], unit: 'shape' },
  { id: 'o-zigzag', name: 'Zigzag', spoken: 'a zigzag line', motifs: [up('zig'), backwards('zig')], unit: 'shape' },
  { id: 'o-fret', name: 'Square wave', spoken: 'a square wave, like the top of a castle wall', motifs: [up('battlement'), backwards('battlement')], unit: 'shape' },
  { id: 'o-key4', name: 'Spirals four ways', spoken: 'square spirals in four positions: as drawn, flipped left to right, flipped upside down, and turned', motifs: [up('key'), backwards('key'), flipped('key'), turned('key')], unit: 'shape' },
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
export const placeWords = (at: number, unit = 'letter') => (Number.isInteger(at) ? `through the middle of a ${unit}` : `between two ${unit}s`);

/** What a move does, as a phrase after "The pattern". */
export function describeMove(m: Move, unit = 'letter'): string {
  switch (m.kind) {
    case 'slide': return 'slid along by one repeat';
    case 'v': return `flipped in a vertical mirror ${placeWords(m.at, unit)}`;
    case 'h': return 'flipped in the horizontal mirror along the middle of the strip';
    case 'r': return `given a half turn about a point ${Number.isInteger(m.at) ? `in the middle of a ${unit}` : `between two ${unit}s`}`;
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

/** The stroke path for a letter or an ornamental tile. */
export const glyphPath = (glyph: string) => LETTER_PATHS[glyph] ?? ORNAMENTS[glyph].path;

/** The SVG transform that draws a 100 × 100 cell in each orientation. */
export const ORIENT: Record<Orientation, string> = {
  0: '',
  1: ' translate(100 0) scale(-1 1)',
  2: ' translate(0 100) scale(1 -1)',
  3: ' rotate(180 50 50)',
};

/**
 * Conway's footprints, drawn as "letters" in the same 100 × 100 cells so the same checker can find
 * their symmetries. `foot` is a right footprint below the middle line with its toes pointing along
 * the strip; `feet` is that print and its mirror image above the line (both feet together);
 * `footUp` is a right footprint in the middle of the cell with its toes pointing up.
 */
export const FOOTPRINT_CATEGORY: Record<string, string> = { foot: 'e', feet: 'eh', footUp: 'e' };

/** The orientations that leave a letter looking the same (its own symmetries). */
function stabilizer(letter: string): Orientation[] {
  const cat = CATEGORIES.find(c => c.id === (LETTER_CATEGORY[letter] ?? ORNAMENTS[letter]?.category ?? FOOTPRINT_CATEGORY[letter]))!;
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
export interface FriezeGroup {
  id: string; conway: string; iuc: string; orbifold: string; answers: Answers;
  /** Conway's footprint picture for the group: the prints left by moving that way, and what they show. */
  footprints: Motif[]; walk: string;
}

const a = (h: number, v: number, r: number, g: number): Answers => ({ h: !!h, v: !!v, r: !!r, g: !!g });
const print = (letter: string, o: Orientation): Motif => ({ letter, o });

export const GROUPS: FriezeGroup[] = [
  { id: 'hop', conway: 'Hop', iuc: 'p1', orbifold: '∞∞', answers: a(0, 0, 0, 0),
    footprints: [print('foot', 0)], walk: 'hopping along on one foot, every print the same' },
  { id: 'step', conway: 'Step', iuc: 'p11g', orbifold: '∞×', answers: a(0, 0, 0, 1),
    footprints: [print('foot', 0), print('foot', 2)], walk: 'walking, left and right footprints taking turns' },
  { id: 'sidle', conway: 'Sidle', iuc: 'p1m1', orbifold: '*∞∞', answers: a(0, 1, 0, 0),
    footprints: [print('footUp', 0), print('footUp', 1)], walk: 'sidling sideways, left and right footprints side by side with toes pointing up' },
  { id: 'jump', conway: 'Jump', iuc: 'p11m', orbifold: '∞*', answers: a(1, 0, 0, 0),
    footprints: [print('feet', 0)], walk: 'jumping with both feet together, one footprint above the other' },
  { id: 'spinning-hop', conway: 'Spinning hop', iuc: 'p2', orbifold: '22∞', answers: a(0, 0, 1, 0),
    footprints: [print('foot', 0), print('foot', 3)], walk: 'hopping on one foot and spinning half a turn with every hop' },
  { id: 'spinning-sidle', conway: 'Spinning sidle', iuc: 'p2mg', orbifold: '2*∞', answers: a(0, 1, 1, 1),
    footprints: [print('footUp', 0), print('footUp', 1), print('footUp', 2), print('footUp', 3)],
    walk: 'sidling sideways and spinning half a turn between steps, so pairs of footprints point up, then down' },
  { id: 'spinning-jump', conway: 'Spinning jump', iuc: 'p2mm', orbifold: '*22∞', answers: a(1, 1, 1, 0),
    footprints: [print('feet', 0), print('feet', 1)], walk: 'jumping with both feet together and spinning half a turn with every jump' },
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
  const u = unitOf(f);
  const said = isSymmetry(f, m)
    ? `The pattern ${describeMove(m, u)}: every ${u} lands exactly on a matching ${u}, so it looks the same.`
    : `The pattern ${describeMove(m, u)}: the ${u}s don't land on matching ${u}s, so it looks different.`;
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
 * Part 1 leaves out glide reflections: first one letter repeated, which has exactly that letter's
 * own symmetries, then Greek borders, none of which has a glide. Part 2 adds glides and the strips
 * that need them.
 */
export interface FriezeLevel {
  friezes: Frieze[];
  /** The picker's rows of buttons, each a labelled set of the friezes above (by id). */
  rows: { label: string; ids: string[] }[];
  moves: typeof MOVE_KINDS;
  questions: typeof QUESTIONS;
  groups: FriezeGroup[];
}

const pickFriezes = (ids: string[]) => ids.map(id => FRIEZES.find(f => f.id === id)!);
const pickGroups = (ids: string[]) => ids.map(id => GROUPS.find(g => g.id === id)!);

const PART_ONE_ROWS = [
  { label: 'One letter repeated', ids: ['G', 'A', 'B', 'N', 'H'] },
  { label: 'Greek borders', ids: ['o-wave', 'o-egg', 'o-laurel', 'o-sspiral', 'o-bead', 'o-key', 'o-anthemion', 'o-volute', 'o-keyturn', 'o-ring'] },
];

const PART_TWO_ROWS = [
  { label: 'Letters with glides', ids: ['Ff', 'Aa'] },
  { label: 'Borders with glides', ids: ['o-olive', 'o-zigzag', 'o-keyflip', 'o-sine', 'o-key4', 'o-fret'] },
  { label: 'One letter repeated', ids: ['G', 'A', 'B', 'N', 'H'] },
];

const level = (rows: FriezeLevel['rows']) => ({ rows, friezes: pickFriezes(rows.flatMap(r => r.ids)) });

export const PART_ONE: FriezeLevel = {
  ...level(PART_ONE_ROWS),
  moves: MOVE_KINDS.filter(m => m.kind !== 'glide'),
  questions: QUESTIONS.filter(q => q.q !== 'g'),
  groups: pickGroups(['hop', 'sidle', 'jump', 'spinning-hop', 'spinning-jump']),
};

export const PART_TWO: FriezeLevel = {
  ...level(PART_TWO_ROWS),
  moves: MOVE_KINDS,
  questions: QUESTIONS,
  groups: GROUPS,
};
