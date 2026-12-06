// Tag systems: look at the first symbol of a word, append that symbol's production to the end, then
// erase the first m symbols (m is the erasure number).
//
// A run halts when the word gets too short to go on, or when the halting symbol (if the system has
// one) reaches the front. "Too short" has two conventions, and a system says which it uses: stop when
// the word has at most m symbols, or only when it has fewer than m (Post's own convention, which
// is the one his 3-tag system and the Collatz system below are usually stated with).

/** 'le': halt at m or fewer symbols. 'lt': halt at fewer than m symbols. */
export type StopRule = 'le' | 'lt';

export interface TagSystem {
  /** Erasure number: how many symbols are removed from the front at each step. */
  m: number;
  /** Production for each symbol, in the order they were written. */
  rules: [string, string][];
  /** Halting symbol, or '' for none. */
  halt: string;
  stop: StopRule;
}

/** How a preset's run ends, for grouping the examples. */
export type PresetKind = 'halt' | 'cycle' | 'grow' | 'open';

export interface Preset {
  id: string;
  name: string;
  kind: PresetKind;
  system: TagSystem;
  word: string;
  blurb: string;
}

export const SHORT: TagSystem = { m: 2, rules: [['a', 'abbb'], ['b', 'b']], halt: '', stop: 'le' };
export const HALTING: TagSystem = { m: 2, rules: [['a', 'ccbaH'], ['b', 'cca'], ['c', 'cc']], halt: 'H', stop: 'le' };
export const CYCLE: TagSystem = { m: 2, rules: [['a', 'abba'], ['b', 'b']], halt: '', stop: 'le' };
export const DOUBLING: TagSystem = { m: 2, rules: [['a', 'bb'], ['b', 'aaaa']], halt: '', stop: 'le' };
export const POST: TagSystem = { m: 3, rules: [['0', '00'], ['1', '1101']], halt: '', stop: 'lt' };
export const COLLATZ: TagSystem = { m: 2, rules: [['a', 'bc'], ['b', 'a'], ['c', 'aaa']], halt: '', stop: 'lt' };

// Every outcome below is checked by logic.test.ts.
export const PRESETS: Preset[] = [
  {
    id: 'halts',
    name: 'Halts',
    kind: 'halt',
    system: SHORT,
    word: 'aaab',
    blurb: 'After 23 steps only bb is left. That is no more than the erasure number, 2, so the run halts.',
  },
  {
    id: 'halting-symbol',
    name: 'Halting symbol',
    kind: 'halt',
    system: HALTING,
    word: 'baa',
    blurb: 'This system has a halting symbol, H. The run stops after 5 steps, as soon as H reaches the front.',
  },
  {
    id: 'cycles',
    name: 'Cycles',
    kind: 'cycle',
    system: CYCLE,
    word: 'aaab',
    blurb: 'At step 20 the word is the same as at step 8, so from then on the same 12 words repeat forever.',
  },
  {
    id: 'grows',
    name: 'Grows forever',
    kind: 'grow',
    system: DOUBLING,
    word: 'aaaa',
    blurb: 'A word of 2k a’s turns into 2k b’s, and 2k b’s turn into 4k a’s. The word doubles every two rounds, so it never halts or repeats.',
  },
  {
    id: 'post',
    name: "Post's 3-tag system",
    kind: 'open',
    system: POST,
    word: '100100100000',
    blurb: 'Emil Post found this one in 1921. Nobody knows whether every starting word ends by halting or cycling.',
  },
  {
    id: 'collatz',
    name: 'Collatz (3N+1)',
    kind: 'open',
    system: COLLATZ,
    word: 'aaa',
    blurb: 'Start with n copies of a. Every time the word is all a’s again, their number is the next Collatz number.',
  },
];

/** Symbols that can't be used, because they separate rules. */
const RESERVED = /[\s,:=>→-]/u;

export const isSymbol = (s: string) => [...s].length === 1 && !RESERVED.test(s);

/** The symbols of a system: the ones with rules, then the halting symbol. */
export function alphabet(sys: TagSystem): string[] {
  const symbols = sys.rules.map(([s]) => s);
  if (sys.halt && !symbols.includes(sys.halt)) symbols.push(sys.halt);
  return symbols;
}

/** Problems that stop a system from running on a word; empty when it's fine. */
export function validate(sys: TagSystem, word: string): string[] {
  const errors: string[] = [];
  if (!Number.isInteger(sys.m) || sys.m < 1) errors.push('The erasure number must be a whole number, 1 or more.');
  if (!sys.rules.length) errors.push('Add at least one rule.');
  if (sys.halt && !isSymbol(sys.halt)) errors.push(`"${sys.halt}" can't be the halting symbol.`);
  if (sys.halt && sys.rules.some(([s]) => s === sys.halt)) errors.push('The halting symbol doesn’t need a rule of its own.');
  const known = new Set(alphabet(sys));
  const missing = new Set<string>();
  for (const [, production] of sys.rules) for (const c of production) if (!known.has(c)) missing.add(c);
  for (const c of word) if (!known.has(c)) missing.add(c);
  if (missing.size) {
    const list = [...missing].join(', ');
    errors.push(`${missing.size === 1 ? 'This symbol has' : 'These symbols have'} no rule: ${list}.`);
  }
  return errors;
}

export const ruleMap = (sys: TagSystem) => new Map(sys.rules);

/** Too short to go on, under the system's convention. */
export const tooShort = (sys: Pick<TagSystem, 'm' | 'stop'>, length: number) =>
  sys.stop === 'le' ? length <= sys.m : length < sys.m;

/** Why a word halts: 'length', 'symbol', or null when the run goes on. */
export function haltReason(sys: TagSystem, word: string): 'length' | 'symbol' | null {
  if (tooShort(sys, [...word].length)) return 'length';
  if (sys.halt !== '' && word.startsWith(sys.halt)) return 'symbol';
  return null;
}

export const isHalted = (sys: TagSystem, word: string) => haltReason(sys, word) !== null;

/** One step, or null when the word has halted. */
export function step(sys: TagSystem, rules: Map<string, string>, word: string): string | null {
  if (isHalted(sys, word)) return null;
  const chars = [...word];
  return chars.slice(sys.m).join('') + (rules.get(chars[0]) ?? '');
}

/** The single symbol a word repeats ("aaaa" gives a), or null. */
export function repeatedSymbol(word: string): string | null {
  const first = word[0];
  if (!first) return null;
  for (const c of word) if (c !== first) return null;
  return first;
}

/** The Collatz numbers the Collatz tag system passes through, in its shortcut form: odd n goes to (3n+1)/2. */
export function collatzShortcut(n: number, limit = 1000): number[] {
  const out = [n];
  while (n > 1 && out.length < limit) {
    n = n % 2 === 0 ? n / 2 : (3 * n + 1) / 2;
    out.push(n);
  }
  return out;
}

export type Outcome =
  | { kind: 'halt'; steps: number; word: string }
  | { kind: 'cycle'; start: number; period: number; word: string }
  /** Gave up: too many steps, or the word got too long ('length'), which suggests it grows forever. */
  | { kind: 'limit'; steps: number; length: number; reason: 'steps' | 'length' };

// Rolling hashes let two long words be compared in constant time: each symbol s at absolute
// position j (counting every symbol ever appended) adds (s + 1)·B^j, and a word's hash is that sum
// divided by B^(position of its first symbol). Two primes below 2^26 keep every product exact in a
// double. Equal hashes are always confirmed symbol by symbol.
const PRIMES = [67108859, 67108837] as const;
const BASE = 131;
const mulmod = (a: number, b: number, p: number) => (a * b) % p;
function powmod(b: number, e: number, p: number) {
  let r = 1;
  for (b %= p; e > 0; e >>= 1, b = mulmod(b, b, p)) if (e & 1) r = mulmod(r, b, p);
  return r;
}
const INV_BASE = PRIMES.map(p => powmod(BASE, p - 2, p));

/** A compact tape for long runs: a ring buffer of symbol indexes, with a rolling hash. */
class Tape {
  buf: Uint8Array;
  head = 0;
  len = 0;
  /** Per prime: sum of (s + 1)·B^j, B^(next position), and B^-(first position). */
  sum = [0, 0];
  powEnd = [1, 1];
  invStart = [1, 1];
  powStart = [1, 1];

  constructor(symbols: number[], capacity = 64) {
    let size = capacity;
    while (size < symbols.length * 2) size *= 2;
    this.buf = new Uint8Array(size);
    symbols.forEach(s => this.push(s));
  }

  at(i: number) {
    return this.buf[(this.head + i) & (this.buf.length - 1)];
  }

  push(s: number) {
    if (this.len === this.buf.length) this.grow();
    this.buf[(this.head + this.len) & (this.buf.length - 1)] = s;
    this.len++;
    for (let k = 0; k < 2; k++) {
      const p = PRIMES[k];
      this.sum[k] = (this.sum[k] + mulmod(s + 1, this.powEnd[k], p)) % p;
      this.powEnd[k] = mulmod(this.powEnd[k], BASE, p);
    }
  }

  grow() {
    const next = new Uint8Array(this.buf.length * 2);
    for (let i = 0; i < this.len; i++) next[i] = this.at(i);
    this.buf = next;
    this.head = 0;
  }

  drop(n: number) {
    for (let i = 0; i < n; i++) {
      const s = this.at(i);
      for (let k = 0; k < 2; k++) {
        const p = PRIMES[k];
        this.sum[k] = (this.sum[k] - mulmod(s + 1, this.powStart[k], p) + p) % p;
        this.powStart[k] = mulmod(this.powStart[k], BASE, p);
        this.invStart[k] = mulmod(this.invStart[k], INV_BASE[k], p);
      }
    }
    this.head = (this.head + n) & (this.buf.length - 1);
    this.len -= n;
  }

  clone() {
    const t = new Tape([], this.buf.length);
    t.buf.set(this.buf);
    t.head = this.head;
    t.len = this.len;
    t.sum = [...this.sum];
    t.powEnd = [...this.powEnd];
    t.invStart = [...this.invStart];
    t.powStart = [...this.powStart];
    return t;
  }

  private hash(k: number) {
    return mulmod(this.sum[k], this.invStart[k], PRIMES[k]);
  }

  equals(o: Tape) {
    if (o.len !== this.len) return false;
    if (o.hash(0) !== this.hash(0) || o.hash(1) !== this.hash(1)) return false;
    for (let i = 0; i < this.len; i++) if (this.at(i) !== o.at(i)) return false;
    return true;
  }

  toIndexes() {
    return Array.from({ length: this.len }, (_, i) => this.at(i));
  }
}

/** Run to the end gives up after this many steps, or when the word passes this many symbols. */
export const MAX_STEPS = 50_000_000;
export const MAX_LENGTH = 2_000_000;

/**
 * Runs a system as far as needed to find out how it ends: it halts, it repeats (Brent's cycle
 * finding, which keeps only two words in memory), or it reaches the step or length limit.
 * Call advance() repeatedly with a budget of steps, so a long run doesn't freeze the page.
 */
export class Runner {
  private symbols: string[];
  private productions: number[][];
  private haltIndex: number;
  private m: number;
  private stop: StopRule;
  private start: Tape;
  private hare: Tape;
  private tortoise: Tape;
  private power = 1;
  private lam = 0;
  /** Steps taken by the hare. */
  steps = 0;
  outcome: Outcome | null = null;
  /** Word length every `stride` steps, for the length chart (at most 2 × MAX_SAMPLES points). */
  lengths: number[] = [];
  stride = 1;
  maxLength: number;

  constructor(sys: TagSystem, word: string, readonly maxSteps = MAX_STEPS, readonly lengthLimit = MAX_LENGTH) {
    this.symbols = alphabet(sys);
    const index = new Map(this.symbols.map((s, i) => [s, i]));
    const rules = ruleMap(sys);
    this.productions = this.symbols.map(s => [...(rules.get(s) ?? '')].map(c => index.get(c) ?? 0));
    this.haltIndex = sys.halt ? (index.get(sys.halt) ?? -1) : -1;
    this.m = sys.m;
    this.stop = sys.stop;
    this.start = new Tape([...word].map(c => index.get(c) ?? 0));
    this.hare = this.start.clone();
    this.tortoise = this.start.clone();
    this.maxLength = this.start.len;
    this.lengths.push(this.start.len);
  }

  private halted(t: Tape) {
    return tooShort({ m: this.m, stop: this.stop }, t.len) || (t.len > 0 && t.at(0) === this.haltIndex);
  }

  private stepTape(t: Tape) {
    const first = t.at(0);
    t.drop(this.m);
    for (const s of this.productions[first]) t.push(s);
  }

  private word(t: Tape) {
    return t.toIndexes().map(i => this.symbols[i]).join('');
  }

  private static readonly MAX_SAMPLES = 1000;

  private sample() {
    if (this.steps % this.stride !== 0) return;
    this.lengths.push(this.hare.len);
    if (this.lengths.length > 2 * Runner.MAX_SAMPLES) {
      this.lengths = this.lengths.filter((_, i) => i % 2 === 0);
      this.stride *= 2;
    }
  }

  /** Take up to `budget` steps. Returns the outcome once it is known. */
  advance(budget: number): Outcome | null {
    if (this.outcome) return this.outcome;
    for (let i = 0; i < budget; i++) {
      if (this.halted(this.hare)) {
        this.outcome = { kind: 'halt', steps: this.steps, word: this.word(this.hare) };
        return this.outcome;
      }
      if (this.steps >= this.maxSteps || this.hare.len > this.lengthLimit) {
        const reason = this.hare.len > this.lengthLimit ? 'length' : 'steps';
        this.outcome = { kind: 'limit', steps: this.steps, length: this.hare.len, reason };
        return this.outcome;
      }
      if (this.power === this.lam) {
        this.tortoise = this.hare.clone();
        this.power *= 2;
        this.lam = 0;
      }
      this.stepTape(this.hare);
      this.steps++;
      this.lam++;
      if (this.hare.len > this.maxLength) this.maxLength = this.hare.len;
      this.sample();
      if (this.hare.equals(this.tortoise)) {
        this.outcome = this.findCycleStart(this.lam);
        return this.outcome;
      }
    }
    return null;
  }

  /** With the period known, find the first step of the cycle. */
  private findCycleStart(period: number): Outcome {
    const a = this.start.clone();
    const b = this.start.clone();
    for (let i = 0; i < period; i++) this.stepTape(b);
    let start = 0;
    while (!a.equals(b)) {
      this.stepTape(a);
      this.stepTape(b);
      start++;
    }
    return { kind: 'cycle', start, period, word: this.word(a) };
  }
}

/** Run to the end in one go (for tests and small systems). */
export function runToEnd(sys: TagSystem, word: string, maxSteps?: number, lengthLimit?: number): Outcome {
  const runner = new Runner(sys, word, maxSteps, lengthLimit);
  let outcome: Outcome | null = null;
  while (!outcome) outcome = runner.advance(1_000_000);
  return outcome;
}
