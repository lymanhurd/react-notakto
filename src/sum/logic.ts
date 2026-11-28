/**
 * Game sums (the packet's "Grand Tournament"): several games side by side.
 * On your turn you move in exactly one of them; whoever makes the last move
 * overall wins. By the Sprague–Grundy theorem the sum's nimber is the Nim sum
 * of the parts' nimbers, so the winning recipe is:
 *   (1) find each game's value, (2) Nim-add them, (3) if the total is 0 you are
 *   in trouble; otherwise change one game whose value v can become v ⊕ total.
 */
import { nimSum } from '../shared/balance';
import { apply, describeMove, isOver, legalMoves, nimber, slowMove } from './components';
import type { CompMove, Component } from './components';

export type SumState = Component[];

export interface SumMove {
  /** Which game (0 = Game A). */
  part: number;
  move: CompMove;
}

export const MIN_PARTS = 2;
export const MAX_PARTS = 4;

export const partName = (i: number) => `Game ${String.fromCharCode(65 + i)}`;

export function nimbers(state: SumState): number[] {
  return state.map(nimber);
}

export function total(state: SumState): number {
  return nimSum(nimbers(state));
}

/** Nobody can move in any game. */
export function isSumOver(state: SumState): boolean {
  return state.every(isOver);
}

export function applySum(state: SumState, { part, move }: SumMove): SumState {
  return state.map((c, i) => (i === part ? apply(c, move) : c));
}

export function legalSumMoves(state: SumState): SumMove[] {
  return state.flatMap((c, part) => legalMoves(c).map(move => ({ part, move })));
}

/** The value each game would need for the total to become 0 (v ⊕ total). */
export function targets(state: SumState): number[] {
  const t = total(state);
  return nimbers(state).map(v => v ^ t);
}

/** Moves that leave a Nim sum of 0. Empty when the total is already 0. */
export function winningSumMoves(state: SumState): SumMove[] {
  if (total(state) === 0) return [];
  const goal = targets(state);
  return state.flatMap((c, part) => legalMoves(c)
    .filter(move => nimber(apply(c, move)) === goal[part])
    .map(move => ({ part, move })));
}

/** Can game `part` be moved to its target value in one move? */
export function canReachTarget(state: SumState, part: number): boolean {
  const goal = targets(state)[part];
  return goal !== nimbers(state)[part] && legalMoves(state[part]).some(m => nimber(apply(state[part], m)) === goal);
}

/**
 * Perfect computer: makes the Nim sum 0 when it can. Otherwise it picks a game
 * that still has moves and plays that game's own patient move.
 */
export function computerSumMove(state: SumState, random: () => number = Math.random): SumMove | null {
  const wins = winningSumMoves(state);
  if (wins.length > 0) return wins[Math.floor(random() * wins.length)];
  const open = state.map((c, part) => ({ c, part })).filter(({ c }) => !isOver(c));
  if (open.length === 0) return null;
  const { c, part } = open[Math.floor(random() * open.length)];
  const move = slowMove(c, random) ?? legalMoves(c)[0];
  return { part, move };
}

export function describeSumMove(state: SumState, { part, move }: SumMove): string {
  return `${describeMove(state[part], move)} in ${partName(part)}`;
}
