// The capital letters drawn as simple strokes in a 100 × 100 box centred on (50, 50), so a
// letter that is symmetric is exactly symmetric (real fonts often aren't: a serif K, a B with a
// smaller top bowl). letters.test.ts checks every letter's symmetries against its category.

/** The four symmetries of a letter: the Klein four-group, also called D₂. */
export type Op = 'e' | 'v' | 'h' | 'r';

export const OPS: { op: Op; label: string; describe: string; transform: string }[] = [
  { op: 'e', label: 'Do nothing', describe: 'left as it is', transform: 'none' },
  { op: 'v', label: 'Vertical mirror', describe: 'flipped across a vertical line, left to right', transform: 'scaleX(-1)' },
  { op: 'h', label: 'Horizontal mirror', describe: 'flipped across a horizontal line, top to bottom', transform: 'scaleY(-1)' },
  { op: 'r', label: 'Half turn', describe: 'turned 180 degrees', transform: 'rotate(180deg)' },
];

/** The five subgroups of D₂ that the capital letters fall into. */
export interface Category { id: string; ops: Op[]; name: string; example: string }

export const CATEGORIES: Category[] = [
  { id: 'e', ops: ['e'], name: 'Only doing nothing', example: 'G' },
  { id: 'ev', ops: ['e', 'v'], name: 'A vertical mirror', example: 'A' },
  { id: 'eh', ops: ['e', 'h'], name: 'A horizontal mirror', example: 'B' },
  { id: 'er', ops: ['e', 'r'], name: 'A half turn', example: 'N' },
  { id: 'all', ops: ['e', 'v', 'h', 'r'], name: 'All four', example: 'H' },
];

/** Stroke paths for each letter (stroked, round ends, no fill). */
export const LETTER_PATHS: Record<string, string> = {
  A: 'M20 90 L50 10 L80 90 M32 58 L68 58',
  B: 'M25 10 L25 90 M25 10 L55 10 A20 20 0 0 1 55 50 L25 50 M25 50 L55 50 A20 20 0 0 1 55 90 L25 90',
  C: 'M78 28 A30 40 0 1 0 78 72',
  D: 'M25 10 L25 90 L45 90 A35 40 0 0 0 45 10 Z',
  E: 'M75 10 L25 10 L25 90 L75 90 M25 50 L65 50',
  F: 'M75 10 L25 10 L25 90 M25 50 L65 50',
  G: 'M78 28 A30 40 0 1 0 80 65 L80 52 L58 52',
  H: 'M25 10 L25 90 M75 10 L75 90 M25 50 L75 50',
  I: 'M50 10 L50 90 M32 10 L68 10 M32 90 L68 90',
  J: 'M70 10 L70 65 A20 25 0 0 1 30 65',
  K: 'M25 10 L25 90 M75 10 L25 50 L75 90',
  L: 'M25 10 L25 90 L75 90',
  M: 'M20 90 L20 10 L50 55 L80 10 L80 90',
  N: 'M25 90 L25 10 L75 90 L75 10',
  O: 'M50 10 A30 40 0 1 1 50 90 A30 40 0 1 1 50 10 Z',
  P: 'M25 90 L25 10 L55 10 A20 20 0 0 1 55 50 L25 50',
  Q: 'M50 10 A30 40 0 1 1 50 90 A30 40 0 1 1 50 10 Z M60 70 L82 92',
  R: 'M25 90 L25 10 L55 10 A20 20 0 0 1 55 50 L25 50 M48 50 L75 90',
  S: 'M72 20 A22 20 0 0 0 28 30 A22 20 0 0 0 50 50 A22 20 0 0 1 72 70 A22 20 0 0 1 28 80',
  T: 'M20 10 L80 10 M50 10 L50 90',
  U: 'M25 10 L25 60 A25 30 0 0 0 75 60 L75 10',
  V: 'M20 10 L50 90 L80 10',
  W: 'M15 10 L32 90 L50 40 L68 90 L85 10',
  X: 'M22 10 L78 90 M78 10 L22 90',
  Y: 'M20 10 L50 50 L80 10 M50 50 L50 90',
  Z: 'M25 10 L75 10 L25 90 L75 90',
};

/** Which category each letter belongs to, as drawn above. */
export const LETTER_CATEGORY: Record<string, string> = {
  F: 'e', G: 'e', J: 'e', L: 'e', P: 'e', Q: 'e', R: 'e',
  A: 'ev', M: 'ev', T: 'ev', U: 'ev', V: 'ev', W: 'ev', Y: 'ev',
  B: 'eh', C: 'eh', D: 'eh', E: 'eh', K: 'eh',
  N: 'er', S: 'er', Z: 'er',
  H: 'all', I: 'all', O: 'all', X: 'all',
};

export const LETTERS = Object.keys(LETTER_PATHS);

export const opInfo = (op: Op) => OPS.find(o => o.op === op)!;
export const categoryOf = (letter: string) => CATEGORIES.find(c => c.id === LETTER_CATEGORY[letter])!;

/** "do nothing and a vertical mirror", for messages. */
export function listOps(ops: Op[]): string {
  const words = ops.map(op => opInfo(op).label.toLowerCase());
  return words.length <= 2 ? words.join(' and ') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}

/** What to tell a student who put a letter in the wrong category. */
export function wrongHint(letter: string, guess: Category): string {
  const truth = categoryOf(letter).ops;
  const extra = guess.ops.find(op => !truth.includes(op));
  const missing = truth.find(op => !guess.ops.includes(op));
  if (extra) return `Not quite: try the ${opInfo(extra).label.toLowerCase()} on ${letter}. Does it still look the same?`;
  return `Not quite: ${letter} has another symmetry. Try the ${opInfo(missing!).label.toLowerCase()}.`;
}

/** How a letter that a move changes looks afterwards, in words. */
const CHANGED: Record<Op, string> = {
  e: '',
  v: 'It now faces the other way.',
  h: 'Its top and bottom have swapped.',
  r: 'It is upside down and faces the other way.',
};

/**
 * What a sighted student sees after a move, in words, for the box's text alternative and the
 * status line: the move, and whether the letter looks the same as before.
 */
export function moveResult(letter: string, op: Op): string {
  const info = opInfo(op);
  return categoryOf(letter).ops.includes(op)
    ? `${letter} ${info.describe}: it looks exactly the same as the original.`
    : `${letter} ${info.describe}: it looks different from the original. ${CHANGED[op]}`;
}
