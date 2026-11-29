/**
 * Race to 21: a running total starts at 0. Players take turns adding 1, 2 or 3
 * (more generally, 1 up to `max`). Whoever makes the total exactly `target` wins.
 *
 * The safe numbers (the positions to leave your opponent) are the totals that
 * differ from the target by a multiple of max + 1: for the classic game,
 * 21, 17, 13, 9, 5 and 1.
 */

export interface Rules {
  /** The number to reach. */
  target: number;
  /** The most you can add in one turn (you can always add 1). */
  max: number;
}

export interface Race extends Rules {
  /** Every total said so far, in order (the total starts at 0, which nobody says). */
  said: number[];
}

/** A move: how much to add. */
export type Add = number;

export const MIN_TARGET = 5;
export const MAX_TARGET = 50;
export const MIN_MAX = 2;
export const MAX_MAX = 6;

export interface Preset extends Rules {
  label: string;
}

export const PRESETS: Preset[] = [
  { target: 21, max: 3, label: 'The classic' },
  { target: 10, max: 2, label: 'Warm-up' },
  { target: 20, max: 3, label: 'Who should start?' },
  { target: 31, max: 4, label: 'Bigger steps' },
  { target: 50, max: 6, label: 'Long race' },
];

export function start({ target, max }: Rules): Race {
  return { target, max, said: [] };
}

export function total(race: Race): number {
  return race.said.length > 0 ? race.said[race.said.length - 1] : 0;
}

/** The target has been reached: the player to move has lost. */
export function isGameOver(race: Race): boolean {
  return total(race) >= race.target;
}

/** The amounts that can be added now: 1 up to max, without passing the target. */
export function legalMoves(race: Race): Add[] {
  const room = Math.min(race.max, race.target - total(race));
  return Array.from({ length: Math.max(0, room) }, (_, i) => i + 1);
}

export function isLegal(race: Race, add: Add): boolean {
  return Number.isInteger(add) && legalMoves(race).includes(add);
}

export function applyMove(race: Race, add: Add): Race {
  if (!isLegal(race, add)) throw new Error(`Can't add ${add} to ${total(race)}`);
  return { ...race, said: [...race.said, total(race) + add] };
}

/** Is n a safe number: a total that leaves the player to move with no winning plan? */
export function isSafe(rules: Rules, n: number): boolean {
  return n >= 0 && n <= rules.target && (rules.target - n) % (rules.max + 1) === 0;
}

/** The safe numbers from smallest to largest (0 is listed when it's safe). */
export function safeNumbers(rules: Rules): number[] {
  const step = rules.max + 1;
  const out: number[] = [];
  for (let n = rules.target % step; n <= rules.target; n += step) out.push(n);
  return out;
}

/** Can the player to move force a win? Yes unless the total is already safe. */
export function isWinning(race: Race): boolean {
  return !isSafe(race, total(race));
}

/** The one amount that reaches the next safe number, or null if the total is already safe. */
export function winningMove(race: Race): Add | null {
  return legalMoves(race).find(a => isSafe(race, total(race) + a)) ?? null;
}

/**
 * The computer: reaches the next safe number when it can. Otherwise it adds a
 * random amount, so the player sees a different game each time and has a
 * chance to grab the next safe number.
 */
export function computerMove(race: Race, random: () => number = Math.random): Add | null {
  if (isGameOver(race)) return null;
  const win = winningMove(race);
  if (win !== null) return win;
  const moves = legalMoves(race);
  return moves[Math.floor(random() * moves.length)];
}

/** "1, 2 or 3" for max 3; "1 or 2" for max 2. */
export function choices(max: number): string {
  const ns = Array.from({ length: max }, (_, i) => String(i + 1));
  return `${ns.slice(0, -1).join(', ')} or ${ns[ns.length - 1]}`;
}

export function rulesLabel({ target, max }: Rules): string {
  return `${target}, add 1–${max}`;
}

export function clampRules({ target, max }: Rules): Rules {
  const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(n)));
  const t = clamp(target, MIN_TARGET, MAX_TARGET);
  return { target: t, max: clamp(max, MIN_MAX, Math.min(MAX_MAX, t - 1)) };
}

export function randomRules(random: () => number = Math.random): Rules {
  return clampRules({ target: 12 + Math.floor(random() * 30), max: 2 + Math.floor(random() * 4) });
}

/** How many numbers sit in each row of the track. */
export function trackColumns(target: number): number {
  if (target <= 10) return target;
  return target <= 28 ? 7 : 10;
}
