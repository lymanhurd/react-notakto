/**
 * The games that can be added together in a game sum. Each one is an impartial
 * game with a nimber (its Grundy value), so the Mex & Nimbers packet's rule
 * applies: the nimber of a sum is the Nim sum (⊕) of the parts' nimbers.
 *
 * Every component is built from the existing game's own logic module; this file
 * only gives them one common shape (moves, apply, nimber, words).
 */
import { mex, nimSum } from '../shared/balance';
import * as nim from '../nim/logic';
import * as silver from '../silver/logic';
import * as wythoff from '../wythoff/logic';
import * as kayles from '../kayles/logic';
import * as grundy from '../grundy/logic';
import * as chomp from '../chomp/logic';

export type GameId = 'nim' | 'kayles' | 'grundy' | 'chomp' | 'silver' | 'wythoff';

export type Component =
  | { game: 'nim'; pile: number }
  | { game: 'kayles'; pins: kayles.Pins }
  | { game: 'grundy'; groups: grundy.Groups }
  | { game: 'chomp'; board: chomp.Board; cols: number }
  | { game: 'silver'; coins: silver.Coins; squares: number }
  | { game: 'wythoff'; pos: wythoff.Pos };

/** A move inside one component. Nim: the pile size left. */
export type CompMove =
  | { game: 'nim'; left: number }
  | { game: 'kayles'; knock: kayles.Knock }
  | { game: 'grundy'; split: grundy.Split }
  | { game: 'chomp'; bite: chomp.Bite }
  | { game: 'silver'; move: silver.Move }
  | { game: 'wythoff'; to: wythoff.Pos };

/** How a component is chosen on the setup screen: a game and one or two sizes. */
export interface Setup {
  game: GameId;
  a: number;
  /** Second size: Chomp columns, or Wythoff pile B. */
  b: number;
  /** A fixed Chomp shape (row lengths, bottom first), for the packet's L-shaped bars. */
  shape?: number[];
}

interface SizeSpec {
  /** What the number counts, singular and plural. */
  one: string;
  many: string;
  min: number;
  max: number;
}

export interface GameInfo {
  id: GameId;
  title: string;
  a: SizeSpec;
  b?: SizeSpec;
  /** Default sizes. */
  start: { a: number; b: number };
  /** Page with the full game. */
  href: string;
}

export const GAMES: GameInfo[] = [
  { id: 'nim', title: 'Nim', href: '/nim/', start: { a: 5, b: 0 },
    a: { one: 'stone', many: 'stones', min: 1, max: nim.MAX_ROW } },
  { id: 'kayles', title: 'Kayles', href: '/kayles/', start: { a: 7, b: 0 },
    a: { one: 'pin', many: 'pins', min: 1, max: 16 } },
  { id: 'grundy', title: "Grundy's Game", href: '/grundy/', start: { a: 9, b: 0 },
    a: { one: 'dot', many: 'dots', min: grundy.MIN_DOTS, max: 20 } },
  { id: 'chomp', title: 'Chomp', href: '/chomp/', start: { a: 3, b: 4 },
    a: { one: 'row', many: 'rows', min: 1, max: 5 },
    b: { one: 'column', many: 'columns', min: 2, max: 8 } },
  { id: 'silver', title: 'Silver Dollar', href: '/silver/', start: { a: 3, b: 0 },
    a: { one: 'coin', many: 'coins', min: 1, max: 5 } },
  { id: 'wythoff', title: "Wythoff's Nim", href: '/wythoff/', start: { a: 3, b: 5 },
    a: { one: 'in pile A', many: 'in pile A', min: 0, max: 10 },
    b: { one: 'in pile B', many: 'in pile B', min: 0, max: 10 } },
];

export const gameInfo = (id: GameId): GameInfo => GAMES.find(g => g.id === id)!;

export const isGameId = (s: string): s is GameId => GAMES.some(g => g.id === s);

export function defaultSetup(game: GameId): Setup {
  return { game, ...gameInfo(game).start };
}

/** Silver Dollar strips get two extra squares per coin, so there is room to move. */
const silverSquares = (coins: number) => Math.min(silver.MAX_SQUARES, 2 * coins + 4);

/** Build the starting position for a setup. Silver Dollar coins are placed at random. */
export function build(s: Setup, random: () => number = Math.random): Component {
  switch (s.game) {
    case 'nim': return { game: 'nim', pile: s.a };
    case 'kayles': return { game: 'kayles', pins: kayles.newPins(s.a) };
    case 'grundy': return { game: 'grundy', groups: [s.a] };
    case 'chomp': {
      const board = s.shape ? [...s.shape] : chomp.rectangle({ rows: s.a, cols: s.b });
      return { game: 'chomp', board, cols: Math.max(...board) };
    }
    case 'silver': {
      const squares = silverSquares(s.a);
      return { game: 'silver', coins: silver.randomCoins(s.a, squares, random), squares };
    }
    case 'wythoff': return { game: 'wythoff', pos: { a: s.a, b: s.b } };
  }
}

// ---- Nimbers -------------------------------------------------

const wythoffMemo = new Map<string, number>();

/** Grundy value of Wythoff's Nim at (a, b): mex over every square one move away. */
export function wythoffValue(p: wythoff.Pos): number {
  const k = wythoff.key(p);
  const known = wythoffMemo.get(k);
  if (known !== undefined) return known;
  const v = mex(wythoff.moves(p).map(wythoffValue));
  wythoffMemo.set(k, v);
  return v;
}

const chompMemo = new Map<string, number>();

/** Grundy value of a Chomp bar: mex over every bite. 0 exactly when the player to move loses. */
export function chompValue(board: chomp.Board): number {
  const k = board.filter(n => n > 0).join(',');
  const known = chompMemo.get(k);
  if (known !== undefined) return known;
  const v = chomp.isGameOver(board)
    ? 0
    : mex(chomp.legalMoves(board).map(m => chompValue(chomp.applyMove(board, m))));
  chompMemo.set(k, v);
  return v;
}

/**
 * The nimber of one component. Games that fall apart into pieces (Kayles runs,
 * Grundy groups, Silver Dollar gaps) are sums themselves, so their pieces are Nim-added.
 */
export function nimber(c: Component): number {
  switch (c.game) {
    case 'nim': return c.pile;
    case 'kayles': return nimSum(kayles.runValues(c.pins));
    case 'grundy': return nimSum(grundy.groupValues(c.groups));
    case 'chomp': return chompValue(c.board);
    case 'silver': return nimSum(silver.piles(c.coins));
    case 'wythoff': return wythoffValue(c.pos);
  }
}

/** The pieces a component has fallen into and their values, when there is more than one. */
export function pieces(c: Component): { label: string; value: number }[] | null {
  if (c.game === 'kayles') {
    const r = kayles.runs(c.pins);
    return r.length > 1 ? r.map(n => ({ label: `run of ${n}`, value: kayles.kaylesValue(n) })) : null;
  }
  if (c.game === 'grundy') {
    const live = c.groups.filter(n => n >= grundy.MIN_DOTS);
    return c.groups.length > 1 ? live.map(n => ({ label: `group of ${n}`, value: grundy.grundyValue(n) })) : null;
  }
  if (c.game === 'silver') {
    const p = silver.piles(c.coins);
    return p.length > 1 ? p.map((n, i) => ({ label: `gap ${i + 1}`, value: n })) : null;
  }
  return null;
}

// ---- Moves ---------------------------------------------------

export function isOver(c: Component): boolean {
  switch (c.game) {
    case 'nim': return c.pile === 0;
    case 'kayles': return kayles.isGameOver(c.pins);
    case 'grundy': return grundy.isGameOver(c.groups);
    case 'chomp': return chomp.isGameOver(c.board);
    case 'silver': return silver.isGameOver(c.coins);
    case 'wythoff': return wythoff.isGameOver(c.pos);
  }
}

export function legalMoves(c: Component): CompMove[] {
  switch (c.game) {
    case 'nim': return Array.from({ length: c.pile }, (_, left) => ({ game: 'nim' as const, left }));
    case 'kayles': return kayles.legalKnocks(c.pins).map(knock => ({ game: 'kayles' as const, knock }));
    case 'grundy': return grundy.legalSplits(c.groups).map(split => ({ game: 'grundy' as const, split }));
    case 'chomp': return chomp.legalMoves(c.board).map(bite => ({ game: 'chomp' as const, bite }));
    case 'silver': return silver.legalMoves(c.coins).map(move => ({ game: 'silver' as const, move }));
    case 'wythoff': return wythoff.moves(c.pos).map(to => ({ game: 'wythoff' as const, to }));
  }
}

export function apply(c: Component, m: CompMove): Component {
  if (c.game !== m.game) throw new Error(`A ${m.game} move can't be played in ${c.game}`);
  switch (c.game) {
    case 'nim': {
      const left = (m as Extract<CompMove, { game: 'nim' }>).left;
      if (left < 0 || left >= c.pile) throw new Error('Illegal Nim move');
      return { game: 'nim', pile: left };
    }
    case 'kayles': return { ...c, pins: kayles.applyKnock(c.pins, (m as Extract<CompMove, { game: 'kayles' }>).knock) };
    case 'grundy': return { ...c, groups: grundy.applySplit(c.groups, (m as Extract<CompMove, { game: 'grundy' }>).split) };
    case 'chomp': {
      const bite = (m as Extract<CompMove, { game: 'chomp' }>).bite;
      if (!chomp.isLegal(c.board, bite)) throw new Error('Illegal bite');
      return { ...c, board: chomp.applyMove(c.board, bite) };
    }
    case 'silver': return { ...c, coins: silver.applyMove(c.coins, (m as Extract<CompMove, { game: 'silver' }>).move) };
    case 'wythoff': return { ...c, pos: wythoff.applyMove(c.pos, (m as Extract<CompMove, { game: 'wythoff' }>).to) };
  }
}

/**
 * The game's own computer move, used when no move wins the sum: each game's
 * computer already knows how to "keep it complicated" (take one stone, nibble a corner…).
 */
export function slowMove(c: Component, random: () => number = Math.random): CompMove | null {
  switch (c.game) {
    case 'nim': return c.pile > 0 ? { game: 'nim', left: c.pile - 1 } : null;
    case 'kayles': {
      const knock = kayles.computerKnock(c.pins, random);
      return knock && { game: 'kayles', knock };
    }
    case 'grundy': {
      const split = grundy.computerSplit(c.groups, random);
      return split && { game: 'grundy', split };
    }
    case 'chomp': {
      const bite = chomp.computerMove(c.board, random);
      return bite && { game: 'chomp', bite };
    }
    case 'silver': {
      const move = silver.computerMove(c.coins, random);
      return move && { game: 'silver', move };
    }
    case 'wythoff': {
      const to = wythoff.computerMove(c.pos, random);
      return to && { game: 'wythoff', to };
    }
  }
}

export function sameMove(x: CompMove | null, y: CompMove | null): boolean {
  return x !== null && y !== null && JSON.stringify(x) === JSON.stringify(y);
}

// ---- Words ---------------------------------------------------

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** The packet's name for a starting component: "Kayles run of 5", "Chomp (3, 3)", … */
export function setupLabel(s: Setup): string {
  switch (s.game) {
    case 'nim': return `Nim pile of ${s.a}`;
    case 'kayles': return `Kayles run of ${s.a}`;
    case 'grundy': return `Grundy group of ${s.a}`;
    case 'chomp': {
      const board = s.shape ?? chomp.rectangle({ rows: s.a, cols: s.b });
      const shape = chomp.label(board);
      return s.shape && board.length > 1 && board[1] === 1 ? `Chomp L ${shape}` : `Chomp ${shape}`;
    }
    case 'silver': return `Silver Dollar, ${plural(s.a, 'coin', 'coins')}`;
    case 'wythoff': return `Wythoff's Nim (${s.a}, ${s.b})`;
  }
}

/** The position in words, for screen readers and the tracker. */
export function describePosition(c: Component): string {
  switch (c.game) {
    case 'nim': return c.pile === 0 ? 'The pile is empty.' : `A pile of ${plural(c.pile, 'stone', 'stones')}.`;
    case 'kayles': {
      const r = kayles.runs(c.pins);
      return r.length === 0 ? 'All pins are down.' : `Runs of standing pins: ${r.join(', ')}.`;
    }
    case 'grundy': return `Groups of dots: ${c.groups.join(', ')}.${grundy.isGameOver(c.groups) ? ' No group can be split.' : ''}`;
    case 'chomp': return chomp.isGameOver(c.board)
      ? 'Only the poisoned square is left.'
      : `Chocolate bar ${chomp.label(c.board)} (row lengths, top to bottom).`;
    case 'silver': return `Coins on squares ${c.coins.map(s => s + 1).join(', ')} of ${c.squares}, counting from the star.`;
    case 'wythoff': return `Pile A has ${plural(c.pos.a, 'stone', 'stones')}, pile B has ${plural(c.pos.b, 'stone', 'stones')}.`;
  }
}

export function describeMove(c: Component, m: CompMove): string {
  switch (m.game) {
    case 'nim': {
      const take = (c as Extract<Component, { game: 'nim' }>).pile - m.left;
      return `take ${plural(take, 'stone', 'stones')} from the Nim pile`;
    }
    case 'kayles': return m.knock.count === 1
      ? `knock down pin ${m.knock.index + 1}`
      : `knock down pins ${m.knock.index + 1} and ${m.knock.index + 2}`;
    case 'grundy': {
      const n = (c as Extract<Component, { game: 'grundy' }>).groups[m.split.group];
      return `split the group of ${n} into ${m.split.left} and ${n - m.split.left}`;
    }
    case 'chomp': return `bite at row ${m.bite.row + 1}, column ${m.bite.col + 1}`;
    case 'silver': return `slide the coin on square ${m.move.from + 1} to square ${m.move.to + 1}`;
    case 'wythoff': return wythoff.describeMove((c as Extract<Component, { game: 'wythoff' }>).pos, m.to);
  }
}

/** "Click a stone…" help line for each game. */
export const HOW: Record<GameId, string> = {
  nim: 'Click a stone to take it and every stone to its right.',
  kayles: 'Click a pin to knock it down, or the link between two standing pins to knock down both.',
  grundy: 'Click a gap to split a group into two groups of different sizes.',
  chomp: 'Click a square to eat it and every square above it and to its right. Never the X!',
  silver: 'Click a coin, then a square toward the star to slide it there (no jumping).',
  wythoff: 'Take any number from one pile, or the same number from both (the links between the rows).',
};

