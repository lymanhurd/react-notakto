// Badges, worked out from what the site already saves in this browser: each game's
// score and the Daily Challenge record. When a badge is first earned, an anonymous
// "badge-earned" count goes to Umami (which badge, which game, how many so far),
// so we can see how far players get. No name or other personal data is sent.
//
// The only thing badges add to localStorage is the date each one was first seen
// (under "badges"), so a game can say "New badge!" the moment one is earned.

import { games } from '../landing/games';
import { readRecord } from './player';
import { load, save } from './storage';
import { track } from './analytics';
import { dateKey, loadDaily, puzzleFor } from '../daily/logic';
import type { Kind } from '../daily/logic';
import { CKINDS, kindFor, loadComputingDaily } from '../computing/daily/logic';
import { LESSON_IDS, loadExplored } from '../computing/explored';
import type { LessonId, Milestone } from '../computing/explored';
import { lessons } from '../computing/lessons';

export const BADGES_KEY = 'badges';

/** Wins without help needed for a game's Master badge. */
export const MASTER_WINS = 3;

/**
 * daily, game and cross are the games' badges; cdaily (puzzle of the day), lesson and course
 * belong to Computing in the Small.
 */
export type BadgeGroup = 'daily' | 'game' | 'cross' | 'cdaily' | 'lesson' | 'course';

export interface Badge {
  id: string;
  title: string;
  /** How to earn it, as a short sentence. */
  how: string;
  group: BadgeGroup;
  /** The game's (or lesson's) title, for game and lesson badges. */
  game?: string;
  /** The game's or lesson's short name ("nim", "silver", "collatz", …), for game and lesson badges. */
  gameId?: string;
  earned: boolean;
}

/** "nim" from "/nim/". */
const slug = (href: string) => href.replace(/\//g, '');

/**
 * Games where the computer can move first and still lose, so the player can win as the
 * second player. (Race to 21 counts: a race to 20 is a second-player win. Chomp and Kayles starts are always first-player wins.)
 */
const SECOND_MOVER_GAMES = new Set(['race-to-21', 'nim', 'misere-nim', 'silver', 'wythoff', 'grundy', 'notakto']);

/** Wins in games where the computer moved first. */
export function readSecondWins(statsKey: string): number {
  try {
    const saved = JSON.parse(localStorage.getItem(statsKey) ?? '{}');
    const n = (statsKey === 'notaktoSession' ? saved?.stats : saved)?.secondWins;
    return typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

const NIM_IN_DISGUISE = ['nim', 'silver', 'kayles', 'grundy'];
const LAST_MOVE_LOSES = ['misere-nim', 'notakto'];

/** Every badge, and whether the saved data shows it as earned. */
export function allBadges(): Badge[] {
  const records = games.map(g => ({ id: slug(g.href), game: g, record: readRecord(g.statsKey) }));
  const byId = new Map(records.map(r => [r.id, r.record]));
  const clean = (id: string) => (byId.get(id)?.cleanWins ?? 0) > 0;

  const daily = loadDaily();
  const solved = Object.keys(daily.days).filter(d => daily.days[d].solved);
  const firstTry = solved.filter(d => daily.days[d].tries === 1).length;
  const kinds = new Set<Kind>(solved.map(d => puzzleFor(d).kind));

  const badges: Badge[] = [
    { id: 'daily-first', title: 'First Puzzle', how: 'Solve a Daily Challenge.', earned: solved.length > 0 },
    { id: 'daily-3', title: 'Hat Trick', how: 'Reach a 3-day Daily Challenge streak.', earned: daily.best >= 3 },
    { id: 'daily-5', title: 'Full Week', how: 'Reach a 5-day streak: one school week.', earned: daily.best >= 5 },
    { id: 'daily-20', title: 'Puzzle Pro', how: 'Reach a 20-day streak: about a school month.', earned: daily.best >= 20 },
    { id: 'daily-sharp', title: 'Sharp Eye', how: 'Solve 5 Daily Challenges on the first try.', earned: firstTry >= 5 },
    {
      id: 'daily-kinds', title: 'All Three Kinds',
      how: "Solve a Nim, a Wythoff's Nim and a Misère Nim Daily Challenge.", earned: kinds.size >= 3,
    },
  ].map(b => ({ ...b, group: 'daily' as const }));

  for (const { id, game, record } of records) {
    const g = { group: 'game' as const, game: game.title, gameId: id };
    badges.push(
      { ...g, id: `${id}-learner`, title: 'Learner', how: `Beat the computer at ${game.title}.`, earned: record.wins > 0 },
      {
        ...g, id: `${id}-strategist`, title: 'Strategist',
        how: `Beat the computer at ${game.title} without help.`, earned: record.cleanWins > 0,
      },
      {
        ...g, id: `${id}-master`, title: 'Master',
        how: `Beat the computer at ${game.title} ${MASTER_WINS} times without help.`,
        earned: record.cleanWins >= MASTER_WINS,
      },
    );
    if (SECOND_MOVER_GAMES.has(id)) {
      badges.push({
        ...g, id: `${id}-second`, title: 'Second Mover',
        how: id === 'notakto'
          ? 'Win with an even number of boards, where the computer moves first.'
          : `Win a game of ${game.title} where the computer moved first.`,
        earned: readSecondWins(game.statsKey) > 0,
      });
    }
  }

  const cross = { group: 'cross' as const };
  badges.push(
    {
      ...cross, id: 'cross-disguise', title: 'Nim in Disguise',
      how: 'Be a Strategist in Nim, the Silver Dollar Game, Kayles and Grundy’s Game: one strategy wins them all.',
      earned: NIM_IN_DISGUISE.every(clean),
    },
    {
      ...cross, id: 'cross-upside-down', title: 'Upside Down',
      how: 'Be a Strategist in Misère Nim and NoTakTo, where the last move loses.',
      earned: LAST_MOVE_LOSES.every(clean),
    },
    {
      ...cross, id: 'cross-explorer', title: 'Explorer', how: 'Beat the computer at least once in every game.',
      earned: records.every(r => r.record.wins > 0),
    },
    {
      ...cross, id: 'cross-grand-master', title: 'Grand Master', how: 'Be a Master in every game.',
      earned: records.every(r => r.record.cleanWins >= MASTER_WINS),
    },
  );
  badges.push(...computingBadges());
  return badges;
}

/** The deep dives in each lesson: one or two badges per lesson beyond "Tried It". */
const DEEP_DIVES: { lesson: LessonId; id: string; title: string; how: string; needs: Milestone[] }[] = [
  {
    lesson: 'collatz', id: 'mountain', title: 'Mountain Climber', needs: ['collatz:27'],
    how: 'Follow 27 all the way down to 1. It climbs as high as 9,232 on the way.',
  },
  {
    lesson: 'collatz', id: 'loop-hunter', title: 'Loop Hunter', needs: ['collatz:negative-loop'],
    how: 'Find a loop among the negative numbers: a path that never reaches 1.',
  },
  {
    lesson: 'tag-systems', id: 'post', title: "Post's Puzzle", needs: ['tag-systems:post'],
    how: "Run Post's 3-tag system, the one nobody has solved in a hundred years.",
  },
  {
    lesson: 'tag-systems', id: 'inventor', title: 'Inventor', needs: ['tag-systems:own-halt'],
    how: 'Write a tag system of your own and run it until it halts.',
  },
  {
    lesson: 'cellular-automata', id: 'classifier', title: 'Classifier',
    needs: ['cellular-automata:class-1', 'cellular-automata:class-2', 'cellular-automata:class-3', 'cellular-automata:class-4'],
    how: "Look at a rule from each of Wolfram's four classes.",
  },
  {
    lesson: 'turing-machines', id: 'busy-beaver', title: 'Busy Beaver', needs: ['turing-machines:bb5'],
    how: 'Run the 5-state champion until it halts, after 47,176,870 steps.',
  },
];

const lessonTitle = (id: LessonId) => lessons.find(l => l.href === `/computing/${id}/`)?.title ?? id;

/** The Computing in the Small badges: puzzle of the day, each lesson, and the whole course. */
function computingBadges(): Badge[] {
  const daily = loadComputingDaily();
  const solved = Object.keys(daily.days).filter(d => daily.days[d].solved);
  const firstTry = solved.filter(d => daily.days[d].tries === 1).length;
  const kinds = new Set(solved.map(kindFor));
  const done = loadExplored();
  const has = (...ms: Milestone[]) => ms.every(m => done[m] !== undefined);

  const badges: Badge[] = [
    { id: 'cdaily-first', title: 'First Run', how: 'Solve a puzzle of the day.', earned: solved.length > 0 },
    { id: 'cdaily-3', title: 'Three in a Row', how: 'Reach a 3-day puzzle streak.', earned: daily.best >= 3 },
    { id: 'cdaily-5', title: 'Full Week', how: 'Reach a 5-day streak: one of each kind of puzzle.', earned: daily.best >= 5 },
    { id: 'cdaily-20', title: 'Steady State', how: 'Reach a 20-day streak: about a school month.', earned: daily.best >= 20 },
    { id: 'cdaily-sharp', title: 'First Try', how: 'Solve 5 puzzles of the day on the first try.', earned: firstTry >= 5 },
    {
      id: 'cdaily-kinds', title: 'Every Kind',
      how: 'Solve all five kinds of puzzle: a class, a rule, Collatz, a tag system and a Turing machine.',
      earned: CKINDS.every(k => kinds.has(k)),
    },
  ].map(b => ({ ...b, group: 'cdaily' as const }));

  for (const lesson of LESSON_IDS) {
    const g = { group: 'lesson' as const, game: lessonTitle(lesson), gameId: lesson };
    badges.push({
      ...g, id: `${lesson}-tried`, title: 'Tried It',
      how: `Open ${lessonTitle(lesson)} and run something.`, earned: has(`${lesson}:run`),
    });
    for (const d of DEEP_DIVES.filter(d => d.lesson === lesson)) {
      badges.push({ ...g, id: `${lesson}-${d.id}`, title: d.title, how: d.how, earned: has(...d.needs) });
    }
  }

  const course = { group: 'course' as const };
  badges.push(
    {
      ...course, id: 'course-explorer', title: 'Explored Every Module',
      how: 'Try every lesson in Computing in the Small.',
      earned: LESSON_IDS.every(l => has(`${l}:run`)),
    },
    {
      ...course, id: 'course-complete', title: 'Course Complete',
      how: 'Earn every lesson badge.',
      earned: DEEP_DIVES.every(d => has(...d.needs)) && LESSON_IDS.every(l => has(`${l}:run`)),
    },
    {
      ...course, id: 'course-two-machines', title: 'One Problem, Two Machines',
      how: 'Run 3N+1 to the end in the Collatz lesson, then run the tag system that computes it.',
      earned: has('collatz:run', 'tag-systems:collatz'),
    },
    {
      ...course, id: 'course-universal', title: 'Universal',
      how: 'Run Rule 110, a tag system and a Turing machine: three tiny machines that can each compute anything.',
      earned: has('cellular-automata:110', 'tag-systems:run', 'turing-machines:run'),
    },
  );
  return badges;
}

/** Dates badges were first seen, by id. */
export function earnedDates(): Record<string, string> {
  return load<Record<string, string>>(BADGES_KEY, {});
}

/**
 * Note the date of any badge earned since the last check and return those badges.
 * Badges are never taken away: once dated, a badge stays earned.
 */
export function syncBadges(today: string = dateKey()): Badge[] {
  const dates = earnedDates();
  const fresh = allBadges().filter(b => b.earned && !dates[b.id]);
  if (fresh.length > 0) {
    save(BADGES_KEY, { ...dates, ...Object.fromEntries(fresh.map(b => [b.id, today])) });
    const before = Object.keys(dates).length;
    fresh.forEach((b, i) => trackBadge(b, before + i + 1));
  }
  return fresh;
}

/**
 * Record a newly earned badge in Umami. `game` is the game's or lesson's short name
 * for game and lesson badges, or the group ("daily", "cross", "cdaily", "course") for the rest;
 * `total` is how many badges this player has earned, counting this one.
 */
function trackBadge(b: Badge, total: number): void {
  track('badge-earned', { badge: b.id, title: b.title, game: b.gameId ?? b.group, group: b.group, total });
}

/** A badge's name with its game, e.g. "Strategist (Nim)". */
export const badgeName = (b: Badge) => (b.game ? `${b.title} (${b.game})` : b.title);
