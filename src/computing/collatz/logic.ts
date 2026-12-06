// The Collatz (3N+1) map and its runs. Numbers are BigInts, so a start of any size works and
// nothing overflows on the way up.

export type RuleKind = 'standard' | 'shortcut';

/** One step: halve an even number; take an odd n to 3n + 1, or straight to (3n + 1)/2 with the shortcut. */
export function next(n: bigint, rule: RuleKind): bigint {
  if (n % 2n === 0n) return n / 2n;
  const up = 3n * n + 1n;
  return rule === 'shortcut' ? up / 2n : up;
}

export const isEven = (n: bigint) => n % 2n === 0n;

export type Outcome =
  /** Reached 1 after `steps` steps. */
  | { kind: 'one'; steps: number }
  /** Came back to a number seen at step `start`, so it repeats every `period` steps without reaching 1. */
  | { kind: 'cycle'; start: number; period: number }
  /** Gave up after `steps` steps without an answer. */
  | { kind: 'limit'; steps: number };

/**
 * How a path ends, given every number in it so far (the start first). Null while it's still going.
 * `seenAt` (where each number first appears) makes the check fast; without it the path is searched.
 */
export function outcomeOf(path: bigint[], seenAt?: Map<bigint, number>): Outcome | null {
  const last = path[path.length - 1];
  const t = path.length - 1;
  if (last === 1n) return { kind: 'one', steps: t };
  const first = seenAt ? seenAt.get(last) : path.indexOf(last);
  if (first !== undefined && first < t) return { kind: 'cycle', start: first, period: t - first };
  return null;
}

/** Far more steps than any start that fits in the starting-number box needs. */
export const MAX_STEPS = 200_000;

export interface Run {
  path: bigint[];
  outcome: Outcome;
}

/** Run from n until it reaches 1, repeats, or hits the step limit. */
export function runToEnd(n: bigint, rule: RuleKind, limit = MAX_STEPS): Run {
  const path = [n];
  const seenAt = new Map<bigint, number>([[n, 0]]);
  for (;;) {
    const done = outcomeOf(path, seenAt);
    if (done) return { path, outcome: done };
    if (path.length - 1 >= limit) return { path, outcome: { kind: 'limit', steps: limit } };
    const m = next(path[path.length - 1], rule);
    if (!seenAt.has(m)) seenAt.set(m, path.length);
    path.push(m);
  }
}

/** The cycle a path ended in, from its first number back to itself. */
export function cycleOf(path: bigint[], outcome: Outcome): bigint[] | null {
  if (outcome.kind === 'one') return [1n];
  if (outcome.kind !== 'cycle') return null;
  return path.slice(outcome.start, outcome.start + outcome.period + 1);
}

/** The cycles of the standard rule on the integers that are known (and believed to be the only ones). */
export const KNOWN_CYCLES: { id: string; start: bigint; name: string }[] = [
  { id: 'one', start: 1n, name: 'The cycle through 1' },
  { id: 'zero', start: 0n, name: 'Zero' },
  { id: 'minus-one', start: -1n, name: 'The cycle through −1' },
  { id: 'minus-five', start: -5n, name: 'The cycle through −5' },
  { id: 'minus-seventeen', start: -17n, name: 'The cycle through −17' },
];

/** A full cycle starting from one of its members, ending where it began. */
export function cycleFrom(start: bigint, rule: RuleKind): bigint[] {
  const out = [start];
  let n = next(start, rule);
  while (n !== start && out.length < 1000) {
    out.push(n);
    n = next(n, rule);
  }
  out.push(start);
  return out;
}

/** The first step at which the path drops below its start (positive starts only). */
export function dropsBelow(path: bigint[]): number | null {
  const start = path[0];
  if (start <= 1n) return null;
  const i = path.findIndex(n => n < start);
  return i < 0 ? null : i;
}

/** The highest number in a path and the first step it appears. */
export function peak(path: bigint[]): { value: bigint; step: number } {
  let best = 0;
  for (let i = 1; i < path.length; i++) if (path[i] > path[best]) best = i;
  return { value: path[best], step: best };
}

/** Steps to reach 1 for every start from 1 to n (index 0 unused), with plain numbers and a memo. */
export function stepsUpTo(n: number, rule: RuleKind): Int32Array {
  const steps = new Int32Array(n + 1);
  for (let start = 2; start <= n; start++) {
    let x = start;
    let count = 0;
    while (x >= start) {
      x = x % 2 === 0 ? x / 2 : rule === 'shortcut' ? (3 * x + 1) / 2 : 3 * x + 1;
      count++;
    }
    // Every start below this one is done, so finish from the table.
    steps[start] = count + steps[x];
  }
  return steps;
}

/** Read a typed whole number ("1,000", "−5" and spaces are fine). Null if it isn't one. */
export function parseStart(text: string): bigint | null {
  const clean = text.replace(/[\s,_]/g, '').replace(/[−–]/g, '-');
  if (!/^[-+]?\d{1,400}$/.test(clean)) return null;
  return BigInt(clean);
}

/** Write a number with thousands separators, or in binary, with a true minus sign. */
export function formatNumber(n: bigint, base: 'decimal' | 'binary' = 'decimal'): string {
  const sign = n < 0n ? '−' : '';
  const abs = n < 0n ? -n : n;
  if (base === 'binary') return sign + abs.toString(2);
  return sign + abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** log10 of |n| (0 for 0), for numbers too big for a plain number. */
export function log10Abs(n: bigint): number {
  const s = (n < 0n ? -n : n).toString();
  if (s === '0') return 0;
  if (s.length <= 15) return Math.log10(Number(s));
  return Math.log10(Number(s.slice(0, 15))) + (s.length - 15);
}
