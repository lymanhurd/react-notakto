// What a student has done in the Computing in the Small lessons, for the course's badges.
// Saved in this browser only, under "computingExplored": each milestone and the date it was
// first reached. Nothing here is sent anywhere (a newly earned badge sends the same anonymous
// "badge-earned" count as the games' badges).

import { load, save } from '../shared/storage';
import { dateKey } from '../daily/logic';

export const EXPLORED_KEY = 'computingExplored';

export type LessonId = 'collatz' | 'tag-systems' | 'cellular-automata' | 'turing-machines';

export const LESSON_IDS: LessonId[] = ['collatz', 'tag-systems', 'cellular-automata', 'turing-machines'];

/**
 * The milestones. "<lesson>:run" means the student did something in that lesson (ran a
 * path, a word, a machine, or chose a rule); the rest are the deep dives.
 */
export type Milestone =
  | `${LessonId}:run`
  | 'collatz:27' | 'collatz:negative-loop'
  | 'tag-systems:post' | 'tag-systems:own-halt' | 'tag-systems:collatz'
  | 'cellular-automata:class-1' | 'cellular-automata:class-2' | 'cellular-automata:class-3' | 'cellular-automata:class-4'
  | 'cellular-automata:110'
  | 'turing-machines:bb5';

/** Event sent on window when a new milestone is saved, so the page can announce new badges. */
export const EXPLORED_EVENT = 'computing-explored';

export function loadExplored(): Partial<Record<Milestone, string>> {
  return load<Partial<Record<Milestone, string>>>(EXPLORED_KEY, {});
}

export const hasExplored = (m: Milestone, saved = loadExplored()) => saved[m] !== undefined;

/** Save milestones not reached before. */
export function markExplored(...milestones: Milestone[]): void {
  const saved = loadExplored();
  const fresh = milestones.filter(m => saved[m] === undefined);
  if (fresh.length === 0) return;
  const today = dateKey();
  save(EXPLORED_KEY, { ...saved, ...Object.fromEntries(fresh.map(m => [m, today])) });
  try {
    window.dispatchEvent(new CustomEvent(EXPLORED_EVENT));
  } catch {
    // No window (tests without a DOM).
  }
}
