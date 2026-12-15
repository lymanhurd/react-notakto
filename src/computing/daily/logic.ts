/**
 * The Computing in the Small puzzle of the day: one question a day about the course's
 * machines, the same for everyone, built from the date (no server). Each weekday has its own
 * kind (Monday a cellular automaton's class, Tuesday Collatz, Wednesday a tag system, Thursday
 * a cellular automaton's rule, Friday a Turing machine); weekends pick a kind at random.
 *
 * The streak record works exactly like the games' Daily Challenge (weekends never break a
 * streak), and reuses its functions, under its own localStorage key.
 */

import { addDays, daysBetween, EMPTY_RECORD, recount } from '../../daily/logic';
import type { DailyRecord } from '../../daily/logic';
import { load } from '../../shared/storage';
import { distinctEquivalents, evolve, initialRow, seededRandom, usedPatterns, wolframClass } from '../cellular-automata/logic';
import type { WolframClass } from '../cellular-automata/logic';
import { runToEnd as collatzRun } from '../collatz/logic';
import { START, step as tmStep, toCode } from '../turing-machines/logic';
import type { Bit, Config, Machine, Move, Rule } from '../turing-machines/logic';

export type CKind = 'ca-class' | 'collatz' | 'tag' | 'ca-rule' | 'tm';

export const CKINDS: CKind[] = ['ca-class', 'collatz', 'tag', 'ca-rule', 'tm'];

export const CKIND_INFO: Record<CKind, { title: string; lesson: string; href: string }> = {
  'ca-class': { title: 'Name the class', lesson: 'Cellular Automata', href: '/computing/cellular-automata/' },
  collatz: { title: 'Collatz', lesson: 'The Collatz Problem', href: '/computing/collatz/' },
  tag: { title: 'Tag system', lesson: 'Tag Systems', href: '/computing/tag-systems/' },
  'ca-rule': { title: 'Find the rule', lesson: 'Cellular Automata', href: '/computing/cellular-automata/' },
  tm: { title: 'Turing machine', lesson: 'Turing Machines and Busy Beavers', href: '/computing/turing-machines/' },
};

/** Puzzle #1 is the day the puzzles started. */
export const FIRST_DAY = '2026-12-14';

/** localStorage key for the streak record (same shape as the games' Daily Challenge). */
export const COMPUTING_DAILY_KEY = 'computingDaily';

export const loadComputingDaily = (): DailyRecord => recount(load(COMPUTING_DAILY_KEY, EMPTY_RECORD));

// ---- The puzzles ----------------------------------------------------------------------------

export interface CaClassPuzzle {
  kind: 'ca-class';
  rule: number;
  seed: number;
  width: number;
  rows: number;
  answer: WolframClass;
}

export interface CaRulePuzzle {
  kind: 'ca-rule';
  rule: number;
  /** The first row, as 0s and 1s. */
  first: number[];
  rows: number;
}

export type CollatzQuestion = 'steps' | 'peak' | 'longest';

export interface CollatzPuzzle {
  kind: 'collatz';
  question: CollatzQuestion;
  /** One start for 'steps' and 'peak'; four to choose from for 'longest'. */
  starts: number[];
  answer: number;
}

export interface TagPuzzle {
  kind: 'tag';
  question: 'halt' | 'cycle';
  /** Each symbol and the word it appends (a 2-tag system: erase 2 symbols each step). */
  rules: [string, string][];
  word: string;
  /** Every word, from the start word on, until it halts or first repeats. */
  words: string[];
  /** Steps to halt, or the cycle's length in steps. */
  answer: number;
  /** For a cycle: the step where the repeated word first appeared. */
  cycleStart?: number;
}

export interface TmPuzzle {
  kind: 'tm';
  question: 'steps' | 'ones';
  machine: Machine;
  /** Every configuration from the start until it halts. */
  trace: Config[];
  answer: number;
}

export type CPuzzleBody = CaClassPuzzle | CaRulePuzzle | CollatzPuzzle | TagPuzzle | TmPuzzle;
export type CPuzzle = CPuzzleBody & { date: string; number: number };

/** Day of the week, 0 Sunday … 6 Saturday. */
function weekday(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** A number from a string, to seed the random number generator. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

type Rand = () => number;
const int = (rand: Rand, lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
const pick = <T,>(rand: Rand, items: readonly T[]): T => items[Math.floor(rand() * items.length)];

/** Monday to Friday each have a kind; Saturday and Sunday pick one from the date. */
export function kindFor(date: string): CKind {
  const day = weekday(date);
  if (day >= 1 && day <= 5) return CKINDS[day - 1];
  return pick(seededRandom(hash(`weekend:${date}`)), CKINDS);
}

// ---- Cellular automaton: which class? ----

/**
 * Rules whose class nobody disputes and whose picture from a random start shows it plainly.
 * Rules like 15, 51 and 170 (class II, but they just shift or flip a random row, so they look
 * random) and the disputed 41, 54 and 106 are left out. Each puzzle shows one of a rule's
 * relatives (mirror image or complement), which always has the same class.
 */
export const CLASS_RULES: Record<WolframClass, number[]> = {
  1: [8, 32, 40, 128, 136, 160, 168],
  2: [1, 4, 5, 12, 19, 23, 36, 50, 72, 76, 94, 104, 108, 132, 178, 200, 232],
  3: [18, 22, 30, 45, 60, 90, 105, 126, 146, 150],
  4: [110],
};

/** One of the lesson's picture widths, so the lesson can show the very same picture. */
export const CLASS_WIDTH = 101;
export const CLASS_ROWS = 70;

function caClass(rand: Rand): CaClassPuzzle {
  const r = rand();
  const cls: WolframClass = r < 0.2 ? 1 : r < 0.5 ? 2 : r < 0.8 ? 3 : 4;
  const rule = pick(rand, distinctEquivalents(pick(rand, CLASS_RULES[cls])));
  return { kind: 'ca-class', rule, seed: int(rand, 1, 999_999), width: CLASS_WIDTH, rows: CLASS_ROWS, answer: wolframClass(rule) };
}

// ---- Cellular automaton: which rule? ----

export const RULE_WIDTH = 16;
export const RULE_ROWS = 10;

function caRule(rand: Rand): CaRulePuzzle {
  // Every rule but the two blank ones, and the first row is chosen so all eight neighborhoods
  // are used: then the picture pins down the rule exactly.
  const rule = int(rand, 1, 254);
  for (;;) {
    const first = Array.from({ length: RULE_WIDTH }, () => (rand() < 0.5 ? 1 : 0));
    if (usedPatterns([Uint8Array.from(first), new Uint8Array(RULE_WIDTH)]) === 255) {
      return { kind: 'ca-rule', rule, first, rows: RULE_ROWS };
    }
  }
}

/** The rows of a rule puzzle. */
export const caRuleRows = (p: CaRulePuzzle) => evolve(p.rule, Uint8Array.from(p.first), p.rows);

/** The rows of a class puzzle (the same as the lesson's picture for that rule and seed). */
export const caClassRows = (p: CaClassPuzzle) => evolve(p.rule, initialRow(p.width, 'random', p.seed), p.rows);

// ---- Collatz ----

/** The path from n to 1 with the usual rule. */
export function collatzPath(n: number): number[] {
  return collatzRun(BigInt(n), 'standard').path.map(Number);
}

export const collatzSteps = (n: number) => collatzPath(n).length - 1;
export const collatzPeak = (n: number) => Math.max(...collatzPath(n));

function collatz(rand: Rand): CollatzPuzzle {
  const r = rand();
  if (r < 0.6) {
    // Short enough to work out by hand.
    for (;;) {
      const n = int(rand, 6, 99);
      const steps = collatzSteps(n);
      if (steps >= 6 && steps <= 30) return { kind: 'collatz', question: 'steps', starts: [n], answer: steps };
    }
  }
  if (r < 0.8) {
    for (;;) {
      const n = int(rand, 5, 60);
      const peak = collatzPeak(n);
      if (peak > n && collatzSteps(n) <= 30) return { kind: 'collatz', question: 'peak', starts: [n], answer: peak };
    }
  }
  for (;;) {
    const starts = new Set<number>();
    while (starts.size < 4) starts.add(int(rand, 5, 40));
    const list = [...starts].sort((a, b) => a - b);
    const steps = list.map(collatzSteps);
    const most = Math.max(...steps);
    if (steps.filter(s => s === most).length === 1) {
      return { kind: 'collatz', question: 'longest', starts: list, answer: list[steps.indexOf(most)] };
    }
  }
}

// ---- Tag systems ----

/** One step of a 2-tag system, or null once the word has fewer than 2 symbols (it halts). */
export function tagStep(rules: [string, string][], word: string): string | null {
  if (word.length < 2) return null;
  const production = rules.find(([s]) => s === word[0])?.[1] ?? '';
  return word.slice(2) + production;
}

/** Run a 2-tag system until it halts or a word repeats, for at most `limit` steps. */
export function tagRun(rules: [string, string][], word: string, limit = 60):
  { words: string[]; end: 'halt' | 'cycle' | 'limit'; cycleStart?: number } {
  const words = [word];
  const seen = new Map([[word, 0]]);
  while (words.length <= limit) {
    const next = tagStep(rules, words[words.length - 1]);
    if (next === null) return { words, end: 'halt' };
    if (next.length > 24) return { words, end: 'limit' };
    const first = seen.get(next);
    words.push(next);
    if (first !== undefined) return { words, end: 'cycle', cycleStart: first };
    seen.set(next, words.length - 1);
  }
  return { words, end: 'limit' };
}

function tag(rand: Rand): TagPuzzle {
  const question = rand() < 0.5 ? 'halt' : 'cycle';
  for (;;) {
    const symbols = rand() < 0.6 ? ['a', 'b'] : ['a', 'b', 'c'];
    const rules = symbols.map(s => [s, Array.from({ length: int(rand, 1, 4) }, () => pick(rand, symbols)).join('')] as [string, string]);
    const word = Array.from({ length: int(rand, 4, 7) }, () => pick(rand, symbols)).join('');
    const run = tagRun(rules, word);
    const steps = run.words.length - 1;
    if (question === 'halt' && run.end === 'halt' && steps >= 4 && steps <= 14) {
      return { kind: 'tag', question, rules, word, words: run.words, answer: steps };
    }
    if (question === 'cycle' && run.end === 'cycle') {
      const period = steps - run.cycleStart!;
      if (period >= 2 && period <= 8 && steps <= 16) {
        return { kind: 'tag', question, rules, word, words: run.words, answer: period, cycleStart: run.cycleStart };
      }
    }
  }
}

// ---- Turing machines ----

/** Run a machine from a blank tape for at most `limit` steps; the trace ends when it halts. */
export function tmTrace(m: Machine, limit = 60): Config[] {
  const trace = [START];
  for (let i = 0; i < limit; i++) {
    const next = tmStep(m, trace[trace.length - 1]);
    if (!next) break;
    trace.push(next);
  }
  return trace;
}

function randomMachine(rand: Rand, states: number): Machine {
  const rules: Rule[] = Array.from({ length: states * 2 }, () => ({
    write: int(rand, 0, 1) as Bit, move: (rand() < 0.5 ? 'L' : 'R') as Move, next: int(rand, 1, states),
  }));
  // Exactly one rule halts, and not the very first one (state A reading 0).
  rules[int(rand, 1, states * 2 - 1)].next = 0;
  return { states, rules };
}

function tm(rand: Rand): TmPuzzle {
  const question = rand() < 0.5 ? 'steps' : 'ones';
  for (;;) {
    const machine = randomMachine(rand, rand() < 0.3 ? 2 : 3);
    const trace = tmTrace(machine);
    const last = trace[trace.length - 1];
    const steps = trace.length - 1;
    if (last.state !== 0 || steps < 5 || steps > 20) continue;
    if (question === 'ones' && last.ones < 2) continue;
    return { kind: 'tm', question, machine, trace, answer: question === 'steps' ? steps : last.ones };
  }
}

export { toCode as machineCode };

// ---- Today's puzzle ----

/** Days since the first puzzle (0 on its day). */
export const daysSinceFirst = (date: string) => daysBetween(FIRST_DAY, date);

export function cPuzzleFor(date: string): CPuzzle {
  const number = daysSinceFirst(date) + 1;
  const kind = kindFor(date);
  const rand = seededRandom(hash(`computing:${date}`));
  const body: CPuzzleBody =
    kind === 'ca-class' ? caClass(rand)
      : kind === 'ca-rule' ? caRule(rand)
        : kind === 'collatz' ? collatz(rand)
          : kind === 'tag' ? tag(rand)
            : tm(rand);
  return { ...body, date, number };
}

/** Is this answer right? Numbers for most kinds; the class (1–4) or the rule number for the CA kinds. */
export function isCorrect(p: CPuzzleBody, answer: number): boolean {
  if (p.kind === 'ca-rule') return answer === p.rule;
  return answer === p.answer;
}

/** The answer, for showing after a solve or when the player asks. */
export const answerOf = (p: CPuzzleBody): number => (p.kind === 'ca-rule' ? p.rule : p.answer);

export const ROMAN = ['', 'I', 'II', 'III', 'IV'] as const;

/** A day after `date`, for "come back tomorrow". */
export const nextDay = (date: string) => addDays(date, 1);
