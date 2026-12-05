// Elementary (one-dimensional, two-state, nearest-neighbor) cellular automata.
//
// A rule is a number 0–255. Bit p of the rule is the new value of a cell whose
// neighborhood (left, self, right) spells p in binary: bit 6 is pattern 110, and so on.

/** The eight neighborhoods, in the usual order 111, 110, …, 000 (left to right on screen). */
export const PATTERNS = [7, 6, 5, 4, 3, 2, 1, 0] as const;

/** "110" for pattern 6. */
export const patternLabel = (p: number) => p.toString(2).padStart(3, '0');

/** New value of a cell with neighborhood pattern p under the rule. */
export const output = (rule: number, p: number) => (rule >> p) & 1;

/** The rule with one pattern's output flipped. */
export const toggleBit = (rule: number, p: number) => rule ^ (1 << p);

/** Reverse a 3-bit pattern: 100 ↔ 001, 110 ↔ 011 (the others are palindromes). */
const reversePattern = (p: number) => ((p & 1) << 2) | (p & 2) | ((p >> 2) & 1);

/** The left–right mirror image of a rule: swap the outputs of 100/001 and 110/011. */
export function mirror(rule: number): number {
  let r = 0;
  for (let p = 0; p < 8; p++) r |= output(rule, reversePattern(p)) << p;
  return r;
}

/** The rule with 0 and 1 swapped everywhere (inputs and output): g(x) = not f(not x). */
export function complement(rule: number): number {
  let r = 0;
  for (let p = 0; p < 8; p++) r |= (1 - output(rule, 7 - p)) << p;
  return r;
}

export interface Equivalent {
  name: 'Original' | 'Mirror' | 'Complement' | 'Mirror + complement';
  rule: number;
}

/** The rule and its three relatives. Some of them may be the same rule. */
export function equivalents(rule: number): Equivalent[] {
  return [
    { name: 'Original', rule },
    { name: 'Mirror', rule: mirror(rule) },
    { name: 'Complement', rule: complement(rule) },
    { name: 'Mirror + complement', rule: mirror(complement(rule)) },
  ];
}

/** The distinct rules among a rule's relatives, in the order Original, Mirror, Complement, Both. */
export function distinctEquivalents(rule: number): number[] {
  return [...new Set(equivalents(rule).map(e => e.rule))];
}

/** The next distinct relative of a rule, cycling back to the start. */
export function nextEquivalent(rule: number): number {
  const all = distinctEquivalents(rule);
  return all[(all.indexOf(rule) + 1) % all.length];
}

/** Small seeded random number generator (mulberry32), so a random start can be reproduced. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A fresh seed from the clock, as a positive whole number below one billion. */
export const seedFromClock = () => Date.now() % 1_000_000_000;

export type Start = 'single' | 'random';

/** The top row: one live cell in the middle, or random cells from the seed. */
export function initialRow(width: number, start: Start, seed: number): Uint8Array {
  const row = new Uint8Array(width);
  if (start === 'single') {
    row[Math.floor(width / 2)] = 1;
  } else {
    const rand = seededRandom(seed);
    for (let i = 0; i < width; i++) row[i] = rand() < 0.5 ? 1 : 0;
  }
  return row;
}

/** One step of the rule. The row wraps around: the left edge's neighbor is the right edge. */
export function step(rule: number, row: Uint8Array): Uint8Array {
  const n = row.length;
  const next = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const p = (row[(i + n - 1) % n] << 2) | (row[i] << 1) | row[(i + 1) % n];
    next[i] = (rule >> p) & 1;
  }
  return next;
}

/** Rows 0…rows-1 of the evolution, starting from the given row. */
export function evolve(rule: number, first: Uint8Array, rows: number): Uint8Array[] {
  const out = [first];
  for (let t = 1; t < rows; t++) out.push(step(rule, out[t - 1]));
  return out;
}

// ---- Properties of a rule (on the infinite line) -----------------------------------
//
// Surjectivity and injectivity use the "pair graph": a node is a pair of two-cell windows
// (u, v); an edge (abc, a'b'c') goes from (ab, a'b') to (bc, b'c') when both windows give
// the same output. A path in it is a pair of rows with the same image.

const pairNode = (u: number, v: number) => u * 4 + v;

function pairGraph(rule: number): number[][] {
  const adj: number[][] = Array.from({ length: 16 }, () => []);
  for (let x = 0; x < 8; x++) {
    for (let y = 0; y < 8; y++) {
      if (output(rule, x) !== output(rule, y)) continue;
      adj[pairNode(x >> 1, y >> 1)].push(pairNode(x & 3, y & 3));
    }
  }
  return adj;
}

const isDiagonal = (node: number) => node >> 2 === (node & 3);

/** Nodes reachable from `starts` (including them) along `adj`. */
function reach(adj: number[][], starts: number[]): Set<number> {
  const seen = new Set(starts);
  const stack = [...starts];
  while (stack.length) {
    const n = stack.pop()!;
    for (const m of adj[n]) if (!seen.has(m)) { seen.add(m); stack.push(m); }
  }
  return seen;
}

/**
 * Surjective (no "Garden of Eden" rows): every row is the image of some row. By the
 * Garden of Eden theorem this holds exactly when no two finite changes of a row give the
 * same image, that is, no path in the pair graph leaves the diagonal and comes back.
 */
export function isSurjective(rule: number): boolean {
  const adj = pairGraph(rule);
  const offStarts: number[] = [];
  for (let n = 0; n < 16; n++) if (isDiagonal(n)) for (const m of adj[n]) if (!isDiagonal(m)) offStarts.push(m);
  // Walk only through off-diagonal nodes; reaching the diagonal again closes a "diamond".
  const seen = new Set<number>();
  const stack = [...offStarts];
  while (stack.length) {
    const n = stack.pop()!;
    if (seen.has(n)) continue;
    seen.add(n);
    for (const m of adj[n]) {
      if (isDiagonal(m)) return false;
      stack.push(m);
    }
  }
  return true;
}

/**
 * Bijective (reversible): no two different infinite rows have the same image. That fails
 * exactly when some bi-infinite path in the pair graph uses an off-diagonal node, i.e. an
 * off-diagonal node can be reached from a cycle and can reach a cycle.
 */
export function isBijective(rule: number): boolean {
  const adj = pairGraph(rule);
  const reverse: number[][] = Array.from({ length: 16 }, () => []);
  adj.forEach((ms, n) => ms.forEach(m => reverse[m].push(n)));
  // A node is on a cycle when it can reach itself.
  const onCycle = [...Array(16).keys()].filter(n => adj[n].some(m => reach(adj, [m]).has(n)));
  const afterCycle = reach(adj, onCycle);
  const beforeCycle = reach(reverse, onCycle);
  for (let n = 0; n < 16; n++) if (!isDiagonal(n) && afterCycle.has(n) && beforeCycle.has(n)) return false;
  return true;
}

/**
 * The shortest "Garden of Eden" segment: a block of cells that no row can produce, or null if the
 * rule is surjective. A breadth-first search over sets of (left, right) cell pairs that could sit
 * under the block read so far (the subset construction on the de Bruijn graph), with 0 tried
 * before 1, so among the shortest it returns the first in that order.
 */
export function shortestOrphan(rule: number): string | null {
  // State: a 4-bit set of the pairs (a, b), pair index 2a + b, that can end a preimage so far.
  const step = (set: number, bit: number) => {
    let next = 0;
    for (let pair = 0; pair < 4; pair++) {
      if (!(set & (1 << pair))) continue;
      for (let c = 0; c < 2; c++) if (output(rule, (pair << 1) | c) === bit) next |= 1 << (((pair & 1) << 1) | c);
    }
    return next;
  };
  const word = new Map<number, string>([[0b1111, '']]);
  let frontier = [0b1111];
  while (frontier.length) {
    const next: number[] = [];
    for (const set of frontier) {
      for (const bit of [0, 1]) {
        const to = step(set, bit);
        const w = word.get(set)! + bit;
        if (to === 0) return w;
        if (!word.has(to)) {
          word.set(to, w);
          next.push(to);
        }
      }
    }
    frontier = next;
  }
  return null;
}

/**
 * The smallest ring on which two different rows give the same next row, as those two rows, or
 * null if there is none up to maxSize cells. On a ring of n cells a row stands for the infinite
 * row that repeats it.
 */
export function ringCollision(rule: number, maxSize = 12): [string, string] | null {
  for (let n = 1; n <= maxSize; n++) {
    const seen = new Map<number, number>();
    for (let row = 0; row < 1 << n; row++) {
      let image = 0;
      for (let i = 0; i < n; i++) {
        const cell = (j: number) => (row >> (n - 1 - ((j + n) % n))) & 1;
        image = (image << 1) | output(rule, (cell(i - 1) << 2) | (cell(i) << 1) | cell(i + 1));
      }
      const other = seen.get(image);
      if (other !== undefined) {
        const bits = (r: number) => r.toString(2).padStart(n, '0');
        return [bits(other), bits(row)];
      }
      seen.set(image, row);
    }
  }
  return null;
}

/** Linear over 0/1 with XOR: the new cell is the XOR of some of left, self, right. */
export function isLinear(rule: number): boolean {
  if (output(rule, 0) !== 0) return false;
  for (let x = 0; x < 8; x++)
    for (let y = 0; y < 8; y++) if (output(rule, x ^ y) !== (output(rule, x) ^ output(rule, y))) return false;
  return true;
}

/** Affine: linear, or the complement of the output of a linear rule. */
export const isAffine = (rule: number) => isLinear(rule) || isLinear(rule ^ 255);

/** For a linear or affine rule, its formula such as "left XOR right" or "NOT (left XOR self)". */
export function linearFormula(rule: number): string | null {
  if (!isAffine(rule)) return null;
  const negated = !isLinear(rule);
  const base = negated ? rule ^ 255 : rule;
  const parts = [[4, 'left'], [2, 'self'], [1, 'right']]
    .filter(([p]) => output(base, p as number))
    .map(([, name]) => name as string);
  const body = parts.length === 0 ? '0' : parts.join(' XOR ');
  if (!negated) return body;
  return parts.length === 0 ? '1' : parts.length === 1 ? `NOT ${body}` : `NOT (${body})`;
}

// ---- Which inputs and bits matter ----------------------------------------------------

/** Does the rule ever look at this input (4 left, 2 self, 1 right)? */
export const dependsOn = (rule: number, input: 4 | 2 | 1) =>
  [0, 1, 2, 3, 4, 5, 6, 7].some(p => output(rule, p) !== output(rule, p ^ input));

/**
 * Neighbors-only rules ignore the middle cell: the new cell depends only on left and right.
 * Then cell x at step t depends only on cells with the same parity of x + t, so the space-time
 * picture splits into two checkerboard halves that never affect each other. There are 16.
 */
export const isNeighborsOnly = (rule: number) => !dependsOn(rule, 2);

/**
 * The patterns (as a bit mask, bit p for pattern p) that are actually looked up while drawing
 * the rows: those in every row but the last. Flipping a rule bit changes the picture exactly
 * when its pattern is in this set, because the first time it is looked up, the next row differs.
 */
export function usedPatterns(rows: Uint8Array[]): number {
  let used = 0;
  for (let t = 0; t + 1 < rows.length && used !== 255; t++) {
    const row = rows[t];
    const n = row.length;
    for (let i = 0; i < n; i++) used |= 1 << ((row[(i + n - 1) % n] << 2) | (row[i] << 1) | row[(i + 1) % n]);
  }
  return used;
}

/** Replace the cells of one parity (0 even, 1 odd) with fresh random cells from the seed. */
export function rerandomizeParity(row: Uint8Array, parity: 0 | 1, seed: number): Uint8Array {
  const out = row.slice();
  const rand = seededRandom(seed);
  for (let i = parity; i < out.length; i += 2) out[i] = rand() < 0.5 ? 1 : 0;
  return out;
}

// ---- Wolfram classes -------------------------------------------------------------------

export type WolframClass = 1 | 2 | 3 | 4;

/**
 * Wolfram's four classes for the 88 essentially different rules (each listed by its smallest
 * relative under mirror and complement), following Genaro Martínez, "A Note on Elementary
 * Cellular Automata Classification" (2013). The classes describe behavior from random starts
 * and are a judgment call; a few rules (41, 54, 106) are placed differently by other authors.
 */
const CLASS_I = [0, 8, 32, 40, 128, 136, 160, 168];
const CLASS_III = [18, 22, 30, 45, 60, 90, 105, 122, 126, 146, 150];
const CLASS_IV = [41, 54, 106, 110];

/** The smallest of a rule's relatives, used to name its equivalence class. */
export const representative = (rule: number) => Math.min(...distinctEquivalents(rule));

export function wolframClass(rule: number): WolframClass {
  const r = representative(rule);
  if (CLASS_I.includes(r)) return 1;
  if (CLASS_III.includes(r)) return 3;
  if (CLASS_IV.includes(r)) return 4;
  return 2;
}

// ---- Flipped cells ------------------------------------------------------------------------

/** A cell flipped by hand: step t (0 is the top row), column x. */
export type Flip = readonly [t: number, x: number];

/**
 * Like evolve, but after each row is computed, the cells flipped by hand in that row are
 * toggled, so the effect of each change can be watched spreading down the picture.
 * Flips outside the picture are ignored.
 */
export function evolveWithFlips(rule: number, first: Uint8Array, rows: number, flips: readonly Flip[]): Uint8Array[] {
  const byRow = new Map<number, number[]>();
  for (const [t, x] of flips) {
    if (t < 0 || t >= rows || x < 0 || x >= first.length) continue;
    byRow.set(t, [...(byRow.get(t) ?? []), x]);
  }
  const apply = (row: Uint8Array, t: number) => {
    for (const x of byRow.get(t) ?? []) row[x] ^= 1;
    return row;
  };
  const out = [apply(first.slice(), 0)];
  for (let t = 1; t < rows; t++) out.push(apply(step(rule, out[t - 1]), t));
  return out;
}

/** Add a flip, or take it away if that cell was already flipped. */
export const toggleFlip = (flips: readonly Flip[], t: number, x: number): Flip[] =>
  flips.some(([ft, fx]) => ft === t && fx === x)
    ? flips.filter(([ft, fx]) => ft !== t || fx !== x)
    : [...flips, [t, x] as const];
