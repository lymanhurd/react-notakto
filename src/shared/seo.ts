// Search and sharing information for every page, used at build time by vite.config.ts
// (canonical links, link-preview tags, structured data, and a short static intro on
// game pages for crawlers that don't run JavaScript) and by SiteFooter (worksheet links).
//
// To add a page: add an entry to PAGES keyed by its URL path, and run
// `node scripts/og-images.mjs` with the dev preview running to make its preview image.

import { games } from '../landing/games';
import { lessons } from '../computing/lessons';

export const SITE_URL = 'https://lymanslogicgames.com';
export const SITE_NAME = "Lyman's Logic Games";
export const AUTHOR = 'Lyman Hurd';
export const STORE_HOME = 'https://www.teacherspayteachers.com/store/lymans-logic-games';

/** A Teachers Pay Teachers packet that goes with a game. */
export interface Worksheet {
  title: string;
  url: string;
  free?: boolean;
}

const tpt = (slugAndId: string) => `https://www.teacherspayteachers.com/Product/${slugAndId}`;

const W = {
  race: { title: 'Race to 21: Work Backwards to Win (free)', url: tpt('FREE-Race-to-21-Work-Backwards-to-Win-Intro-to-the-Math-of-Games-510-18559257'), free: true },
  nim: { title: 'Nim Strategy & Power-of-2 Logic Puzzles', url: tpt('The-Math-of-Winning-Nim-Strategy-Power-of-2-Logic-Puzzles-Grades-510-18401644') },
  silver: { title: "Conway's Silver Dollar Game & Hidden Nim Puzzles", url: tpt('Conways-Silver-Dollar-Game-Hidden-Nim-Puzzles-Grades-510-18416626') },
  wythoff1: { title: "Wythoff's Nim & Safe-Square Logic Puzzles", url: tpt('The-Math-of-Winning-Wythoffs-Nim-Safe-Square-Logic-Puzzles-Grades-510-18449663') },
  wythoff2: { title: "Level 2 Wythoff's Nim: Mex & the Golden Ratio", url: tpt('The-Math-of-Winning-Level-2-Wythoffs-Nim-Mex-the-Golden-Ratio-Grades-712-18525481') },
  misere: { title: 'Misère Nim & Last-Stone-Loses Logic Puzzles', url: tpt('The-Math-of-Winning-Misere-Nim-Last-Stone-Loses-Logic-Puzzles-Grades-510-18545875') },
  notakto1: { title: 'NoTakTo Part 1: One & Two Boards', url: tpt('The-Math-of-Winning-NoTakTo-Strategy-One-Two-Boards-Misere-Tic-Tac-Toe-18549941') },
  notakto2: { title: 'NoTakTo Part 2: Three or More Boards', url: tpt('The-Math-of-Winning-NoTakTo-Part-2-Three-or-More-Boards-Misere-Tic-Tac-Toe-18556573') },
  mex: { title: 'Mex, Nimbers & Sprague–Grundy', url: tpt('The-Math-of-Winning-Mex-Nimbers-SpragueGrundy-Grundy-Kayles-Chomp-712-18546236') },
} satisfies Record<string, Worksheet>;

/** The worksheets for each page, keyed like SiteFooter's pageName(): the first part of the path. */
export const WORKSHEETS: Record<string, Worksheet[]> = {
  'race-to-21': [W.race],
  nim: [W.nim],
  silver: [W.silver],
  wythoff: [W.wythoff1, W.wythoff2],
  kayles: [W.mex],
  grundy: [W.mex],
  chomp: [W.mex],
  sum: [W.mex],
  'misere-nim': [W.misere],
  notakto: [W.notakto1, W.notakto2],
  'discussion.html': [W.notakto1, W.notakto2],
};

/** A store or product link tagged so TpT referral reports show it came from this site. */
export function withUtm(url: string, page: string): string {
  return `${url}?utm_source=lymanslogicgames.com&utm_medium=website&utm_campaign=${encodeURIComponent(page)}`;
}

export type PageKind = 'home' | 'game' | 'lesson' | 'hub' | 'about' | 'contact' | 'page';

export interface PageSeo {
  kind: PageKind;
  /** Preview image under public/, 1200×630. */
  image: string;
  /** Short line on the preview image. */
  tagline: string;
  /** What a player learns (game and lesson pages): the static intro and structured data use it. */
  teaches?: string;
  /** Topics for structured data. */
  about?: string[];
  /**
   * An unreleased page: reachable by its URL but not linked from the site, and asking search
   * engines not to index it. Also list it in SITEMAP_EXCLUDE in vite.config.ts.
   */
  noindex?: boolean;
}

const og = (name: string) => `/images/og/${name}.jpg`;

export const PAGES: Record<string, PageSeo> = {
  '/': { kind: 'home', image: og('site'), tagline: 'Free math strategy games and logic puzzles for Grades 5–10' },
  '/race-to-21/': {
    kind: 'game', image: og('race-to-21'), tagline: 'Add 1, 2 or 3. Whoever says 21 wins.',
    teaches: 'Working backwards from the goal to find the safe numbers (every fourth number, counting back from 21), the first idea in the mathematics of games.',
    about: ['Combinatorial game theory', 'Working backwards', 'Modular arithmetic'],
  },
  '/nim/': {
    kind: 'game', image: og('nim'), tagline: 'Take the last stone and win. Learn the strategy that never loses.',
    teaches: 'The winning strategy for Nim: split each row into power-of-two clusters and leave an even number of each size (the Nim sum, or binary XOR).',
    about: ['Nim', 'Combinatorial game theory', 'Binary numbers', 'Nim sum'],
  },
  '/silver/': {
    kind: 'game', image: og('silver'), tagline: "John Conway's coin-sliding game, with Nim hiding inside.",
    teaches: 'How the gaps between coins in the Silver Dollar Game become Nim piles, so the Nim strategy wins it too.',
    about: ['Silver Dollar Game', 'Staircase Nim', 'John Conway', 'Combinatorial game theory'],
  },
  '/wythoff/': {
    kind: 'game', image: og('wythoff'), tagline: 'Two piles, a queen on a grid, and the golden ratio.',
    teaches: "The safe squares of Wythoff's Nim, found by a sieve on the grid and by mex, and the golden-ratio formula behind them.",
    about: ["Wythoff's game", 'Golden ratio', 'Mex', 'Beatty sequences'],
  },
  '/kayles/': {
    kind: 'game', image: og('kayles'), tagline: 'Knock down one pin or two. Take the last pin and win.',
    teaches: 'Giving each run of pins a Nim value (its nimber) with mex, then combining runs with the Nim sum.',
    about: ['Kayles', 'Sprague–Grundy theorem', 'Nimbers', 'Mex'],
  },
  '/grundy/': {
    kind: 'game', image: og('grundy'), tagline: 'Split a group into two unequal groups. Make the last split.',
    teaches: "Computing Grundy values with mex, and an unsolved question: do the values of Grundy's Game ever repeat?",
    about: ["Grundy's game", 'Sprague–Grundy theorem', 'Nimbers', 'Open problems'],
  },
  '/chomp/': {
    kind: 'game', image: og('chomp'), tagline: "Eat the chocolate bar, but don't take the poisoned square.",
    teaches: 'The strategy-stealing argument that the first player can always win Chomp, and the winning plans for square and two-row bars.',
    about: ['Chomp', 'Strategy stealing', 'Combinatorial game theory'],
  },
  '/misere-nim/': {
    kind: 'game', image: og('misere-nim'), tagline: 'Nim where taking the last stone loses.',
    teaches: 'How the Nim strategy carries over to misère play, and the one moment near the end where it changes.',
    about: ['Misère Nim', 'Misère play', 'Nim sum', 'Combinatorial game theory'],
  },
  '/notakto/': {
    kind: 'game', image: og('notakto'), tagline: 'Tic-tac-toe where everyone plays X, and three in a row loses.',
    teaches: 'Winning NoTakTo on one board, then on two or more boards at once, where the number of boards decides who should win.',
    about: ['Notakto', 'Misère tic-tac-toe', 'Misère play', 'Combinatorial game theory'],
  },
  '/discussion.html': { kind: 'page', image: og('notakto'), tagline: 'How to win NoTakTo, from one board to many.' },
  '/sum/': {
    kind: 'game', image: og('sum'), tagline: 'Play two games at once, and add them with the Nim sum.',
    teaches: 'The Sprague–Grundy theorem in action: every game is worth a nimber, and the Nim sum of the nimbers tells you who wins the sum of games.',
    about: ['Sum of games', 'Sprague–Grundy theorem', 'Nimbers', 'Nim sum'],
  },
  '/daily/': {
    kind: 'game', image: og('daily'), tagline: 'A new winning-move puzzle every day.',
    teaches: "Practicing the Nim, Wythoff's Nim and Misère Nim strategies: find the winning move in one new position each day.",
    about: ['Nim', "Wythoff's game", 'Misère Nim', 'Logic puzzles'],
  },
  '/computing/': { kind: 'hub', image: og('computing'), tagline: 'Simple rules, surprising machines.' },
  '/computing/collatz/': {
    kind: 'lesson', image: og('collatz'), tagline: 'Halve it, or triple it and add 1. Does every number reach 1?',
    teaches: 'The Collatz (3N+1) problem: following paths, charting them, and finding the loops among the negative numbers.',
    about: ['Collatz conjecture', '3x+1 problem', 'Number theory'],
  },
  '/computing/tag-systems/': {
    kind: 'lesson', image: og('tag-systems'), tagline: 'Cross off the front, add to the end, repeat.',
    teaches: "How tag systems compute: Post's 3-tag system, a tag system for 3N+1, and systems you design yourself.",
    about: ['Tag systems', 'Emil Post', 'Models of computation'],
  },
  '/computing/cellular-automata/': {
    kind: 'lesson', image: og('cellular-automata'), tagline: 'One row of cells, one simple rule, endless patterns.',
    teaches: 'The 256 elementary cellular automata, from simple triangles to chaos and the Rule 110 computer.',
    about: ['Cellular automata', 'Elementary cellular automaton', 'Rule 110', 'Models of computation'],
  },
  '/computing/turing-machines/': {
    kind: 'lesson', image: og('turing-machines'), tagline: 'How many 1s can n states write before halting?',
    teaches: "How a Turing machine follows its rule table, and Radó's busy beaver game: the record holders for 1 to 5 states, and why BB(n) can't be computed.",
    about: ['Turing machine', 'Busy beaver', 'Halting problem', 'Models of computation'],
  },
  '/computing/daily/': {
    kind: 'lesson', image: og('computing-daily'), tagline: 'A new Computing in the Small puzzle every day.',
    teaches: "Practicing the course's ideas: Wolfram's classes and rule numbers for cellular automata, Collatz paths, tag systems and Turing machines, one puzzle a day.",
    about: ['Cellular automata', 'Collatz conjecture', 'Tag systems', 'Turing machine', 'Logic puzzles'],
  },
  '/symmetry/': { kind: 'page', image: og('site'), tagline: 'Turn it, flip it, slide it: the mathematics of patterns.', noindex: true },
  '/symmetry/friezes/': { kind: 'page', image: og('site'), tagline: 'Strips of one repeated letter, and the symmetries they share with that letter.', noindex: true },
  '/symmetry/glides/': { kind: 'page', image: og('site'), tagline: 'Flip, then slide half a repeat: the glide reflection and all seven frieze groups.', noindex: true },
  '/symmetry/restriction/': { kind: 'page', image: og('site'), tagline: 'Why a lattice allows only 2-, 3-, 4- and 6-fold turns.', noindex: true },
  '/symmetry/letters/': { kind: 'page', image: og('site'), tagline: 'Which capital letters look the same in a mirror or upside down?', noindex: true },
  '/about/': { kind: 'about', image: og('site'), tagline: 'Lyman Hurd and the Mathematics of Games class' },
  '/contact/': { kind: 'contact', image: og('site'), tagline: 'Questions, ideas and classroom stories welcome' },
  '/accessibility/': { kind: 'page', image: og('site'), tagline: 'Keyboard play, screen readers, and settings for every game' },
  '/privacy/': { kind: 'page', image: og('site'), tagline: 'No cookies, no accounts' },
  '/progress/': { kind: 'page', image: og('site'), tagline: 'Your wins in every game' },
};

/** The card title and description for a game or lesson page, from the landing page catalogs. */
export function catalogEntry(path: string): { title: string; description: string } | undefined {
  return games.find(g => g.href === path) ?? lessons.find(l => l.href === path);
}
