import { SKELET } from './skelet';

// Busy beaver Turing machines: two symbols (0 and 1), a tape that starts all 0s, states A, B, C...
// (stored as 1..n), start in state A, and "go to state Z" (stored as 0) means halt. The halting move still writes its symbol,
// moves the head and counts as a step (the usual convention, which makes BB(1) = Σ(1) = 1).

export type Bit = 0 | 1;
export type Move = 'L' | 'R';

export interface Rule {
  write: Bit;
  move: Move;
  /** Next state, 1..n, or 0 to halt. */
  next: number;
}

export interface Machine {
  /** Number of states, 1..MAX_STATES. */
  states: number;
  /** One rule per (state, symbol read): rules[(state - 1) * 2 + read]. */
  rules: Rule[];
}

export const MAX_STATES = 6;

const LETTERS = 'ABCDEF';

/** A state's name: A for 1, B for 2, ..., and Z for halt (0). */
export const stateName = (n: number) => (n === 0 ? 'Z' : LETTERS[n - 1] ?? String(n));

/** Index of the rule for a state and the symbol under the head. */
export const ruleIndex = (state: number, read: Bit) => (state - 1) * 2 + read;

/**
 * The records. BB(n) is the most steps an n-state machine takes before halting (also written
 * S(n)); Σ(n) is the most 1s it can leave on the tape. For 3 states, different machines hold
 * the two records.
 */
export const RECORDS: { n: number; steps: number; ones: number }[] = [
  { n: 1, steps: 1, ones: 1 },
  { n: 2, steps: 6, ones: 4 },
  { n: 3, steps: 21, ones: 6 },
  { n: 4, steps: 107, ones: 13 },
  { n: 5, steps: 47_176_870, ones: 4098 },
];

export const recordFor = (n: number) => RECORDS.find(r => r.n === n) ?? null;

// ---- Machine codes ---------------------------------------------------------------------------
// The standard text format used by the Busy Beaver Challenge: one group of six characters per
// state (A is state 1, B state 2, ...), "write move next" for reading 0 then reading 1, with Z
// (or H) for halt and --- for a rule that is never used. Example: 1RB1LB_1LA1RZ.

export function toCode(m: Machine): string {
  const groups: string[] = [];
  for (let s = 1; s <= m.states; s++) {
    groups.push(([0, 1] as const).map(b => {
      const r = m.rules[ruleIndex(s, b)];
      return `${r.write}${r.move}${stateName(r.next)}`;
    }).join(''));
  }
  return groups.join('_');
}

/** Read a machine code, or explain what is wrong with it. */
export function parseCode(text: string): { machine: Machine } | { error: string } {
  const groups = text.trim().toUpperCase().split(/[_\s]+/).filter(Boolean);
  if (!groups.length) return { error: 'Type a machine code, such as 1RB1LB_1LA1RZ.' };
  if (groups.length > MAX_STATES) return { error: `This page runs machines with at most ${MAX_STATES} states.` };
  const rules: Rule[] = [];
  for (let s = 0; s < groups.length; s++) {
    const g = groups[s];
    if (g.length !== 6) return { error: `State ${LETTERS[s]} needs 6 characters, like 1RB1LZ; "${g}" has ${g.length}.` };
    for (let b = 0; b < 2; b++) {
      const t = g.slice(b * 3, b * 3 + 3);
      if (t === '---') {
        rules.push({ write: 1, move: 'R', next: 0 });
        continue;
      }
      const m = /^([01])([LR])([A-FHZ])$/.exec(t);
      if (!m) return { error: `"${t}" in state ${LETTERS[s]} should be a 0 or 1, then L or R, then a state letter or Z.` };
      const next = m[3] === 'Z' || m[3] === 'H' ? 0 : LETTERS.indexOf(m[3]) + 1;
      rules.push({ write: Number(m[1]) as Bit, move: m[2] as Move, next });
    }
  }
  const machine = { states: groups.length, rules };
  // A code the table can't run is refused whole, so it never changes the table.
  const problems = validate(machine);
  if (problems.length) return { error: problems[0] };
  return { machine };
}

/** What is wrong with a rule table, if anything. */
export function validate(m: Machine): string[] {
  const errors: string[] = [];
  m.rules.forEach((r, i) => {
    if (r.next > m.states) {
      errors.push(`The rule for state ${stateName(Math.floor(i / 2) + 1)} reading ${i % 2} goes to state ${stateName(r.next)}, but there ${m.states === 1 ? 'is only state A' : `are only states A to ${stateName(m.states)}`}.`);
    }
  });
  if (!m.rules.some(r => r.next === 0)) {
    errors.push('No rule goes to Z (halt), so this machine could never halt. Make at least one rule halt.');
  }
  return errors;
}

/** Same rules? */
export const sameMachine = (a: Machine, b: Machine) => toCode(a) === toCode(b);

/** A machine with every rule "write 1, move right, halt". */
export function blankMachine(states: number): Machine {
  return { states, rules: Array.from({ length: states * 2 }, () => ({ write: 1, move: 'R', next: 0 })) };
}

/** Change the number of states, keeping the rules that are still there. */
export function resize(m: Machine, states: number): Machine {
  const rules = Array.from({ length: states * 2 }, (_, i) => m.rules[i] ?? { write: 1 as Bit, move: 'R' as Move, next: 0 });
  return { states, rules };
}

/** A random machine with exactly one halting rule (Math.random by default). */
export function randomMachine(states: number, random = Math.random): Machine {
  const pick = (n: number) => Math.floor(random() * n);
  const rules: Rule[] = Array.from({ length: states * 2 }, () => ({
    write: pick(2) as Bit, move: pick(2) ? 'R' : 'L', next: 1 + pick(states),
  }));
  // The very first rule (state 1 reading 0) shouldn't halt, or the run is over in one step.
  const halt = states === 1 ? 1 : 1 + pick(states * 2 - 1);
  rules[halt].next = 0;
  return { states, rules };
}

// ---- Presets -----------------------------------------------------------------------------------

/** record: a busy beaver champion; never: never halts; hard: never halts, but that is hard to prove. */
export type PresetKind = 'record' | 'never' | 'hard';

export interface Preset {
  id: string;
  name: string;
  kind: PresetKind;
  code: string;
  blurb: string;
}

export const PRESETS: Preset[] = [
  {
    id: 'bb1', name: '1 state BB', kind: 'record', code: '1RZ1RZ',
    blurb: 'The 1-state champion: write a 1 and halt. 1 step, one 1. (Its rule for reading 1 is never used.)',
  },
  {
    id: 'bb2', name: '2 state BB', kind: 'record', code: '1RB1LB_1LA1RZ',
    blurb: 'The 2-state champion holds both records: 6 steps and four 1s.',
  },
  {
    id: 'bb3-steps', name: '3 state BB (most steps)', kind: 'record', code: '1RB1RZ_1LB0RC_1LC1LA',
    blurb: 'Runs 21 steps, the most for 3 states, but leaves only five 1s.',
  },
  {
    id: 'bb3-ones', name: "3 state BB (most 1's)", kind: 'record', code: '1RB1RZ_0RC1RB_1LC1LA',
    blurb: 'Leaves six 1s, the most for 3 states, in only 14 steps. For 3 states the two records belong to different machines.',
  },
  {
    id: 'bb4', name: '4 state BB', kind: 'record', code: '1RB1LB_1LA0LC_1RZ1LD_1RD0RA',
    blurb: "Brady's 4-state champion holds both records: 107 steps and thirteen 1s.",
  },
  {
    id: 'bb5', name: '5 state BB', kind: 'record', code: '1RB1LC_1RC1RB_1RD0LE_1LA1LD_1RZ0LA',
    blurb: 'The 5-state champion found by Marxen and Buntrock: 47,176,870 steps and 4,098 1s. Step by step shows only the start; Skip to the end runs it all.',
  },
  {
    id: 'forever', name: '1 state (never halts)', kind: 'never', code: '1RA1RZ',
    blurb: 'Write a 1, move right, stay in state A. The head only ever reads 0s, so the halting rule is never used: it writes 1s forever.',
  },
];

/** Notes added to the blurbs of a few of Skelet's machines. */
const SKELET_NOTES: Record<number, string> = {
  1: ' Pavel Kropitz and Shawn Ligocki showed that it does settle into a pattern that repeats every 8,468,569,863 steps, moving along the tape, but it may take as many as about 5.4 × 10^51 steps to get there.',
  17: " One of the very hardest: Chris Xu's 2024 paper proving that it never halts was one of the last pieces of the proof of BB(5).",
  33: ' Skelet #33, #34 and #35 differ only in their last rule (state E reading 1).',
  34: ' Skelet #33, #34 and #35 differ only in their last rule (state E reading 1).',
  35: ' Skelet #33, #34 and #35 differ only in their last rule (state E reading 1).',
};

/**
 * Skelet's 43 machines, shown behind the "More" button. Skip to the end runs each one past BB(5),
 * which shows it never halts only because BB(5) itself has been proved.
 */
export const SKELET_PRESETS: Preset[] = SKELET.map(({ n, code, id }) => ({
  id: `skelet${n}`,
  name: `#${n}`,
  kind: 'hard',
  code,
  blurb: `Skelet #${n} is one of 43 five-state machines that Georgi Georgiev ("Skelet") could not settle with his 2003 program (it is machine #${id.toLocaleString('en-US')} in the Busy Beaver Challenge's list). It never halts, but nobody could prove that until the 2024 proof that BB(5) = 47,176,870 settled all 43. Skip to the end runs it past 47,176,870 steps, which shows it never halts only because that proof is done.${SKELET_NOTES[n] ?? ''}`,
}));

/** Every example, for looking one up by id or by its rules. */
export const ALL_PRESETS: Preset[] = [...PRESETS, ...SKELET_PRESETS];

export const presetMachine = (p: Preset) => (parseCode(p.code) as { machine: Machine }).machine;

// ---- Step by step --------------------------------------------------------------------------------

/** A snapshot of the machine: the tape from cell `lo` on, where the head is, and the state. */
export interface Config {
  /** The tape cells lo, lo+1, ... as '0' and '1'; every cell outside is 0. */
  tape: string;
  lo: number;
  pos: number;
  /** Current state, or 0 once halted. */
  state: number;
  ones: number;
  /** The rule that led here (null at the start). */
  via: number | null;
}

export const START: Config = { tape: '0', lo: 0, pos: 0, state: 1, ones: 0, via: null };

export const readAt = (c: Config, pos: number): Bit =>
  (pos >= c.lo && pos < c.lo + c.tape.length && c.tape[pos - c.lo] === '1' ? 1 : 0);

/** One step, or null if the machine has halted. */
export function step(m: Machine, c: Config): Config | null {
  if (c.state === 0) return null;
  const read = readAt(c, c.pos);
  const via = ruleIndex(c.state, read);
  const r = m.rules[via];
  let { tape, lo } = c;
  const i = c.pos - lo;
  tape = tape.slice(0, i) + r.write + tape.slice(i + 1);
  const pos = c.pos + (r.move === 'R' ? 1 : -1);
  // Keep the head's cell on the stored tape.
  if (pos < lo) {
    tape = '0' + tape;
    lo = pos;
  } else if (pos >= lo + tape.length) {
    tape += '0';
  }
  return { tape, lo, pos, state: r.next, ones: c.ones - read + r.write, via };
}

/**
 * A key for spotting a repeat: the state, the 1s on the tape and where the head is relative to
 * them. Two snapshots with the same key behave the same from then on (one may be shifted along
 * the tape), so if a key comes back the machine repeats forever.
 */
export function configKey(c: Config): string {
  const first = c.tape.indexOf('1');
  if (first < 0) return `${c.state}|`;
  const last = c.tape.lastIndexOf('1');
  return `${c.state}|${c.pos - c.lo - first}|${c.tape.slice(first, last + 1)}`;
}

/**
 * Does the head run off into blank tape forever? True when the head is on a 0 with only 0s
 * beyond it in some direction, and following the rules for reading 0 from here keeps moving
 * that way and comes back to a state without halting.
 */
export function runsAway(m: Machine, state: number, read: (offset: number) => Bit, blankRight: boolean, blankLeft: boolean): Move | null {
  if (state === 0 || read(0) !== 0) return null;
  for (const dir of ['R', 'L'] as const) {
    if (dir === 'R' ? !blankRight : !blankLeft) continue;
    const visited = new Set<number>();
    let s = state;
    while (s !== 0) {
      if (visited.has(s)) return dir;
      visited.add(s);
      const r = m.rules[ruleIndex(s, 0)];
      if (r.move !== dir) break;
      s = r.next;
    }
  }
  return null;
}

/** runsAway for a step-by-step snapshot. */
export function configRunsAway(m: Machine, c: Config): Move | null {
  const i = c.pos - c.lo;
  return runsAway(
    m, c.state, off => readAt(c, c.pos + off),
    c.tape.indexOf('1', i + 1) < 0,
    i === 0 || c.tape.lastIndexOf('1', i - 1) < 0,
  );
}

// ---- Skip to the end ----------------------------------------------------------------------------

/** Skip to the end stops after this many steps (only 6-state machines can get there; see below). */
export const MAX_RUN = 50_000_000;

export type Outcome =
  | { kind: 'halt'; steps: number; ones: number }
  /** The head runs off into blank tape forever. */
  | { kind: 'away'; steps: number; ones: number; dir: Move }
  /** It ran past the record for its number of states, so it can never halt. */
  | { kind: 'record'; steps: number; ones: number; record: number }
  | { kind: 'cap'; steps: number; ones: number };

/** Runs a machine at full speed a chunk at a time, on a tape that grows as needed. */
export class Runner {
  steps = 0;
  ones = 0;
  /** Leftmost and rightmost cells visited, relative to the start. */
  minPos = 0;
  maxPos = 0;
  outcome: Outcome | null = null;
  /** 1s on the tape every `stride` steps from the start, for the chart (at most 2 × MAX_SAMPLES). */
  samples: number[] = [];
  stride = 1;
  static readonly MAX_SAMPLES = 1000;
  private nextSample = 0;
  private tape = new Uint8Array(1024);
  private origin = 512;
  private pos = 0;
  private state = 1;
  private readonly write: Uint8Array;
  private readonly move: Int8Array;
  private readonly next: Uint8Array;
  private readonly record: number | null;

  constructor(private readonly machine: Machine, start: Config = START, startSteps = 0, before: number[] = []) {
    const n = machine.rules.length;
    this.write = new Uint8Array(n);
    this.move = new Int8Array(n);
    this.next = new Uint8Array(n);
    machine.rules.forEach((r, i) => {
      this.write[i] = r.write;
      this.move[i] = r.move === 'R' ? 1 : -1;
      this.next[i] = r.next;
    });
    this.record = recordFor(machine.states)?.steps ?? null;
    // Start from a step-by-step snapshot, so Skip to the end carries on from where the trace is.
    this.state = start.state;
    this.pos = start.pos;
    for (let p = start.lo; p < start.lo + start.tape.length; p++) {
      if (start.tape[p - start.lo] === '1') this.set(p, 1);
    }
    this.ones = start.ones;
    this.steps = startSteps;
    // The 1s counted step by step before this run (one per step), thinned to fit.
    this.samples = before.slice(0, startSteps);
    while (this.samples.length > 2 * Runner.MAX_SAMPLES) {
      this.samples = this.samples.filter((_, i) => i % 2 === 0);
      this.stride *= 2;
    }
    this.nextSample = this.samples.length * this.stride;
    this.minPos = Math.min(start.lo, start.pos);
    this.maxPos = Math.max(start.lo + start.tape.length - 1, start.pos);
    this.ensure(this.pos);
  }

  /** Make sure cell p fits on the tape, growing it on both sides. */
  private ensure(p: number) {
    const i = p + this.origin;
    if (i >= 0 && i < this.tape.length) return;
    const bigger = new Uint8Array(this.tape.length * 2);
    const shift = this.tape.length / 2;
    bigger.set(this.tape, shift);
    this.tape = bigger;
    this.origin += shift;
    this.ensure(p);
  }

  private set(p: number, b: Bit) {
    this.ensure(p);
    this.tape[p + this.origin] = b;
  }

  /** Cells from `from` to `to`, as '0'/'1'. */
  slice(from: number, to: number): string {
    let s = '';
    for (let p = from; p <= to; p++) {
      const i = p + this.origin;
      s += i >= 0 && i < this.tape.length && this.tape[i] ? '1' : '0';
    }
    return s;
  }

  /** Take up to `budget` steps; returns the outcome once the run is over. */
  advance(budget: number): Outcome | null {
    if (this.outcome) return this.outcome;
    const { write, move, next } = this;
    let { tape, origin, pos, state, steps, ones, minPos, maxPos, nextSample } = this;
    const limit = Math.min(MAX_RUN, this.record !== null ? this.record + 1 : MAX_RUN);
    const stop = Math.min(steps + budget, limit);
    while (state !== 0 && steps < stop) {
      if (steps === nextSample) {
        this.sample(ones);
        nextSample = this.nextSample;
      }
      let i = pos + origin;
      if (i < 0 || i >= tape.length) {
        this.tape = tape;
        this.origin = origin;
        this.ensure(pos);
        tape = this.tape;
        origin = this.origin;
        i = pos + origin;
      }
      const read = tape[i];
      const r = (state - 1) * 2 + read;
      tape[i] = write[r];
      ones += write[r] - read;
      pos += move[r];
      state = next[r];
      steps++;
      if (pos < minPos) minPos = pos;
      else if (pos > maxPos) maxPos = pos;
    }
    Object.assign(this, { tape, origin, pos, state, steps, ones, minPos, maxPos, nextSample });
    this.ensure(pos);

    const dir = state === 0 ? null : this.away();
    if (state === 0) this.outcome = { kind: 'halt', steps, ones };
    else if (dir) this.outcome = { kind: 'away', steps, ones, dir };
    else if (this.record !== null && steps > this.record) this.outcome = { kind: 'record', steps, ones, record: this.record };
    else if (steps >= MAX_RUN) this.outcome = { kind: 'cap', steps, ones };
    return this.outcome;
  }

  private sample(ones: number) {
    this.samples.push(ones);
    if (this.samples.length > 2 * Runner.MAX_SAMPLES) {
      this.samples = this.samples.filter((_, i) => i % 2 === 0);
      this.stride *= 2;
    }
    this.nextSample = this.samples.length * this.stride;
  }

  /** Points for the chart of 1s against steps: the samples, then where the run is now. */
  points(): [number, number][] {
    const pts = this.samples.map((o, i) => [i * this.stride, o] as [number, number]);
    if (!pts.length || pts[pts.length - 1][0] < this.steps) pts.push([this.steps, this.ones]);
    return pts;
  }

  private away(): Move | null {
    const at = (p: number): Bit => {
      const i = p + this.origin;
      return i >= 0 && i < this.tape.length && this.tape[i] ? 1 : 0;
    };
    let blankRight = true;
    for (let p = this.pos + 1; p <= this.maxPos && blankRight; p++) if (at(p)) blankRight = false;
    let blankLeft = true;
    for (let p = this.pos - 1; p >= this.minPos && blankLeft; p--) if (at(p)) blankLeft = false;
    return runsAway(this.machine, this.state, off => at(this.pos + off), blankRight, blankLeft);
  }
}

/** Run to the end in one go (for tests). */
export function runToEnd(m: Machine): Outcome {
  const r = new Runner(m);
  let out: Outcome | null = null;
  while (!out) out = r.advance(5_000_000);
  return out;
}
