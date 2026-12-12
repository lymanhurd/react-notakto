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

/** Which category each letter belongs to, as drawn above (Greek letters and symbols are added below). */
export const LETTER_CATEGORY: Record<string, string> = {
  F: 'e', G: 'e', J: 'e', L: 'e', P: 'e', Q: 'e', R: 'e',
  A: 'ev', M: 'ev', T: 'ev', U: 'ev', V: 'ev', W: 'ev', Y: 'ev',
  B: 'eh', C: 'eh', D: 'eh', E: 'eh', K: 'eh',
  N: 'er', S: 'er', Z: 'er',
  H: 'all', I: 'all', O: 'all', X: 'all',
};

/** The Latin capitals, A to Z. */
export const LETTERS = Object.keys(LETTER_PATHS);

const O_PATH = 'M50 10 A30 40 0 1 1 50 90 A30 40 0 1 1 50 10 Z';
const S_PATH = LETTER_PATHS.S;

/** The Greek capitals that look different from every Latin capital, drawn the same way. */
const GREEK_OWN: Record<string, { path: string; category: string }> = {
  'Γ': { path: 'M75 10 L25 10 L25 90', category: 'e' },
  'Δ': { path: 'M50 10 L20 90 L80 90 Z', category: 'ev' },
  'Θ': { path: `${O_PATH} M35 50 L65 50`, category: 'all' },
  'Λ': { path: 'M20 90 L50 10 L80 90', category: 'ev' },
  'Ξ': { path: 'M25 10 L75 10 M33 50 L67 50 M25 90 L75 90', category: 'all' },
  'Π': { path: 'M25 90 L25 10 L75 10 L75 90', category: 'ev' },
  'Σ': { path: 'M75 10 L25 10 L55 50 L25 90 L75 90', category: 'eh' },
  'Φ': { path: 'M50 10 L50 90 M50 25 A28 25 0 0 0 50 75 A28 25 0 0 0 50 25 Z', category: 'all' },
  'Ψ': { path: 'M50 10 L50 90 M20 15 L20 35 A30 30 0 0 0 80 35 L80 15', category: 'ev' },
  'Ω': { path: 'M20 90 L38 90 A30 34 0 1 1 62 90 L80 90', category: 'ev' },
};

/**
 * The whole Greek alphabet in order, with each letter's name. A capital that looks like a Latin one
 * (alpha looks like A) is drawn with that Latin letter's strokes, so it has the same symmetries.
 */
const GREEK_ALPHABET: [string, string, string?][] = [
  ['Α', 'alpha', 'A'], ['Β', 'beta', 'B'], ['Γ', 'gamma'], ['Δ', 'delta'], ['Ε', 'epsilon', 'E'],
  ['Ζ', 'zeta', 'Z'], ['Η', 'eta', 'H'], ['Θ', 'theta'], ['Ι', 'iota', 'I'], ['Κ', 'kappa', 'K'],
  ['Λ', 'lambda'], ['Μ', 'mu', 'M'], ['Ν', 'nu', 'N'], ['Ξ', 'xi'], ['Ο', 'omicron', 'O'], ['Π', 'pi'],
  ['Ρ', 'rho', 'P'], ['Σ', 'sigma'], ['Τ', 'tau', 'T'], ['Υ', 'upsilon', 'Y'], ['Φ', 'phi'],
  ['Χ', 'chi', 'X'], ['Ψ', 'psi'], ['Ω', 'omega'],
];

/** The name of each Greek capital, such as gamma for Γ. */
export const GREEK_NAMES: Record<string, string> = Object.fromEntries(GREEK_ALPHABET.map(([ch, name]) => [ch, name]));

const GREEK: Record<string, { path: string; category: string; name: string }> = Object.fromEntries(
  GREEK_ALPHABET.map(([ch, name, latin]) => [ch, {
    ...(latin ? { path: LETTER_PATHS[latin], category: LETTER_CATEGORY[latin] } : GREEK_OWN[ch]),
    name: `capital ${name}`,
  }]),
);

/** Symbols, chosen so every one of the five groups has some. */
const SYMBOLS: Record<string, { path: string; category: string; name: string }> = {
  '+': { path: 'M50 20 L50 80 M20 50 L80 50', category: 'all', name: 'plus sign' },
  '×': { path: 'M25 25 L75 75 M75 25 L25 75', category: 'all', name: 'times sign' },
  '=': { path: 'M20 35 L80 35 M20 65 L80 65', category: 'all', name: 'equals sign' },
  '÷': { path: 'M20 50 L80 50 M50 24 L50 25 M50 75 L50 76', category: 'all', name: 'division sign' },
  '∞': { path: 'M50 50 C35 30 10 30 10 50 C10 70 35 70 50 50 C65 30 90 30 90 50 C90 70 65 70 50 50 Z', category: 'all', name: 'infinity sign' },
  '^': { path: 'M25 60 L50 30 L75 60', category: 'ev', name: 'caret' },
  '↑': { path: 'M50 90 L50 12 M28 34 L50 12 L72 34', category: 'ev', name: 'up arrow' },
  '♥': { path: 'M50 85 L20 50 A16 16 0 0 1 50 30 A16 16 0 0 1 80 50 Z', category: 'ev', name: 'heart' },
  '☆': { path: 'M50.00 16.00 L59.99 42.25 L88.04 43.64 L66.17 61.25 L73.51 88.36 L50.00 73.00 L26.49 88.36 L33.83 61.25 L11.96 43.64 L40.01 42.25 Z', category: 'ev', name: 'five-pointed star' },
  '<': { path: 'M75 20 L25 50 L75 80', category: 'eh', name: 'less-than sign' },
  '>': { path: 'M25 20 L75 50 L25 80', category: 'eh', name: 'greater-than sign' },
  '→': { path: 'M10 50 L88 50 M66 28 L88 50 L66 72', category: 'eh', name: 'right arrow' },
  '%': { path: 'M75 20 L25 80 M21 28 A9 9 0 1 0 39 28 A9 9 0 1 0 21 28 M61 72 A9 9 0 1 0 79 72 A9 9 0 1 0 61 72', category: 'er', name: 'percent sign' },
  '~': { path: 'M15 55 C30 30 40 30 50 50 C60 70 70 70 85 45', category: 'er', name: 'tilde' },
  '$': { path: `${S_PATH} M50 4 L50 96`, category: 'er', name: 'dollar sign' },
  '#': { path: 'M40 15 L30 85 M70 15 L60 85 M18 35 L85 35 M15 65 L82 65', category: 'er', name: 'slanted number sign' },
  '?': { path: 'M30 30 A20 20 0 1 1 50 52 L50 65 M50 85 L50 86', category: 'e', name: 'question mark' },
  '✓': { path: 'M20 55 L42 78 L82 22', category: 'e', name: 'check mark' },
};

for (const [ch, { path, category }] of Object.entries({ ...GREEK, ...SYMBOLS })) {
  LETTER_PATHS[ch] = path;
  LETTER_CATEGORY[ch] = category;
}

const SPOKEN: Record<string, string> = Object.fromEntries(
  Object.entries({ ...GREEK, ...SYMBOLS }).map(([ch, { name }]) => [ch, name]),
);

/** How a screen reader should say a character: Latin letters as themselves, the rest by name. */
export const spoken = (ch: string) => SPOKEN[ch] ?? ch;

/** A character as written in messages: a Greek letter with its name, as in "Γ (gamma)", so students learn the names. */
export const named = (ch: string) => (GREEK_NAMES[ch] ? `${ch} (${GREEK_NAMES[ch]})` : ch);

/** The sets of characters the demo can sort. */
export interface Alphabet { id: string; label: string; noun: string; chars: string[] }

export const ALPHABETS: Alphabet[] = [
  { id: 'latin', label: 'Latin capitals', noun: 'letter', chars: LETTERS },
  { id: 'greek', label: 'Greek capitals', noun: 'letter', chars: Object.keys(GREEK) },
  { id: 'symbols', label: 'Symbols', noun: 'symbol', chars: Object.keys(SYMBOLS) },
];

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
  if (extra) return `Not quite: try the ${opInfo(extra).label.toLowerCase()} on ${named(letter)}. Does it still look the same?`;
  return `Not quite: ${named(letter)} has another symmetry. Try the ${opInfo(missing!).label.toLowerCase()}.`;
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
    ? `${named(letter)} ${info.describe}: it looks exactly the same as the original.`
    : `${named(letter)} ${info.describe}: it looks different from the original. ${CHANGED[op]}`;
}
