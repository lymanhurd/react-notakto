// Tag systems: delete the first m symbols of a word and append the production of the first one.
//
// A word halts when it is shorter than the deletion number m, or when it starts with the halting
// symbol (if the system has one). This is the definition on Wikipedia's "Tag system" page; Post's
// own 3-tag system halts at 00 (or any word shorter than 3).

export interface TagSystem {
  /** Deletion number: how many symbols are removed from the front at each step. */
  m: number;
  /** Production for each symbol, in the order they were written. */
  rules: [string, string][];
  /** Halting symbol, or '' for none. */
  halt: string;
}

export interface Preset {
  id: string;
  name: string;
  system: TagSystem;
  word: string;
  blurb: string;
}

export const POST: TagSystem = { m: 3, rules: [['0', '00'], ['1', '1101']], halt: '' };
export const COLLATZ: TagSystem = { m: 2, rules: [['a', 'bc'], ['b', 'a'], ['c', 'aaa']], halt: '' };
export const HALTING: TagSystem = { m: 2, rules: [['a', 'ccbaH'], ['b', 'cca'], ['c', 'cc']], halt: 'H' };

export const PRESETS: Preset[] = [
  {
    id: 'post',
    name: "Post's tag system",
    system: POST,
    word: '100100100000',
    blurb: 'Emil Post found this one in 1921. Nobody knows whether every starting word ends by halting or repeating.',
  },
  {
    id: 'collatz',
    name: 'Collatz (3N+1)',
    system: COLLATZ,
    word: 'aaa',
    blurb: 'Start with n copies of a. Every time the word is all a’s again, their number is the next Collatz number.',
  },
  {
    id: 'halting',
    name: 'Halting symbol',
    system: HALTING,
    word: 'baa',
    blurb: 'A system with a special symbol H: the run stops as soon as H reaches the front of the word.',
  },
];

/** Symbols that can't be used, because they separate rules. */
const RESERVED = /[\s,:=>→-]/u;

export const isSymbol = (s: string) => [...s].length === 1 && !RESERVED.test(s);

/**
 * Read rules written one per line (or separated by commas) as "a -> bc", "a → bc", "a: bc" or "a = bc".
 * An empty production is allowed ("b ->").
 */
export function parseRules(text: string): { rules: [string, string][]; errors: string[] } {
  const rules: [string, string][] = [];
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const raw of text.split(/[\n,;]/)) {
    const line = raw.trim();
    if (!line) continue;
    const match = /^(\S)\s*(?:->|→|:|=)\s*(\S*)$/u.exec(line);
    if (!match) {
      errors.push(`Couldn't read "${line}". Write a rule like a → bc.`);
      continue;
    }
    const [, symbol, production] = match;
    if (!isSymbol(symbol)) {
      errors.push(`"${symbol}" can't be a symbol.`);
    } else if (seen.has(symbol)) {
      errors.push(`${symbol} has two rules.`);
    } else {
      seen.add(symbol);
      rules.push([symbol, production]);
    }
  }
  return { rules, errors };
}

export const formatRules = (rules: [string, string][]) => rules.map(([s, p]) => `${s} → ${p}`).join('\n');

/** The symbols of a system: the ones with rules, then the halting symbol. */
export function alphabet(sys: TagSystem): string[] {
  const symbols = sys.rules.map(([s]) => s);
  if (sys.halt && !symbols.includes(sys.halt)) symbols.push(sys.halt);
  return symbols;
}

/** Problems that stop a system from running on a word; empty when it's fine. */
export function validate(sys: TagSystem, word: string): string[] {
  const errors: string[] = [];
  if (!Number.isInteger(sys.m) || sys.m < 1) errors.push('The deletion number must be a whole number, 1 or more.');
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

export const isHalted = (sys: TagSystem, word: string) =>
  [...word].length < sys.m || (sys.halt !== '' && word.startsWith(sys.halt));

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
  | { kind: 'limit'; steps: number; length: number };

/** A compact tape for long runs: a ring buffer of symbol indexes. */
class Tape {
  buf: Uint8Array;
  head = 0;
  len = 0;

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
  }

  grow() {
    const next = new Uint8Array(this.buf.length * 2);
    for (let i = 0; i < this.len; i++) next[i] = this.at(i);
    this.buf = next;
    this.head = 0;
  }

  drop(n: number) {
    this.head = (this.head + n) & (this.buf.length - 1);
    this.len -= n;
  }

  clone() {
    const t = new Tape([], this.buf.length);
    t.buf.set(this.buf);
    t.head = this.head;
    t.len = this.len;
    return t;
  }

  equals(o: Tape) {
    if (o.len !== this.len) return false;
    for (let i = 0; i < this.len; i++) if (this.at(i) !== o.at(i)) return false;
    return true;
  }

  toIndexes() {
    return Array.from({ length: this.len }, (_, i) => this.at(i));
  }
}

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

  constructor(sys: TagSystem, word: string, readonly maxSteps = 50_000_000, readonly lengthLimit = 2_000_000) {
    this.symbols = alphabet(sys);
    const index = new Map(this.symbols.map((s, i) => [s, i]));
    const rules = ruleMap(sys);
    this.productions = this.symbols.map(s => [...(rules.get(s) ?? '')].map(c => index.get(c) ?? 0));
    this.haltIndex = sys.halt ? (index.get(sys.halt) ?? -1) : -1;
    this.m = sys.m;
    this.start = new Tape([...word].map(c => index.get(c) ?? 0));
    this.hare = this.start.clone();
    this.tortoise = this.start.clone();
    this.maxLength = this.start.len;
    this.lengths.push(this.start.len);
  }

  private halted(t: Tape) {
    return t.len < this.m || (t.len > 0 && t.at(0) === this.haltIndex);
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
        this.outcome = { kind: 'limit', steps: this.steps, length: this.hare.len };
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
export function runToEnd(sys: TagSystem, word: string, maxSteps?: number): Outcome {
  const runner = new Runner(sys, word, maxSteps);
  let outcome: Outcome | null = null;
  while (!outcome) outcome = runner.advance(1_000_000);
  return outcome;
}
