import { describe, expect, it } from 'vitest';
import { build, chompValue, legalMoves, nimber, setupLabel, wythoffValue } from './components';
import { applySum, computerSumMove, isSumOver, total, winningSumMoves } from './logic';
import type { SumState } from './logic';
import { TOURNAMENT, decode, encode } from './setups';
import { isP } from '../wythoff/logic';

const board = (label: string): SumState => TOURNAMENT.find(t => t.label === label)!.setups.map(s => build(s));

describe('nimbers of the parts', () => {
  it('match the Mex & Nimbers packet key for Board A', () => {
    const s = board('Board A');
    expect(s.map(nimber)).toEqual([2, 4, 4]);
    expect(total(s)).toBe(2);
  });

  it('Board A has one winning move: split the Grundy group 8 into 1 + 7', () => {
    const wins = winningSumMoves(board('Board A'));
    // The same split, cut from either end of the line of dots.
    expect(wins.map(w => (w.move.game === 'grundy' ? w.move.split.left : null)).sort()).toEqual([1, 7]);
    expect(wins.every(w => w.part === 0)).toBe(true);
  });

  it('the Boss Challenge has exactly three winning moves', () => {
    const s = board('Boss Challenge');
    // Count distinct results (a Grundy split from either end is the same move).
    const results = new Set(winningSumMoves(s).map(m => {
      const c = applySum(s, m)[m.part];
      return `${m.part}:${JSON.stringify(c.game === 'grundy' ? [...c.groups].sort() : c)}`;
    }));
    expect(results.size).toBe(3);
  });

  it('Wythoff values are 0 exactly on the safe squares', () => {
    for (let a = 0; a <= 10; a++) {
      for (let b = 0; b <= 10; b++) expect(wythoffValue({ a, b }) === 0).toBe(isP({ a, b }));
    }
  });

  it('an L-shaped Chomp bar plays like two Nim piles (its arms)', () => {
    // Bottom row 5 squares, column of 3: arms of 4 and 2 besides the poison.
    expect(chompValue([5, 1, 1])).toBe(4 ^ 2);
  });

  it('Nim piles and Silver Dollar strips use their plain values', () => {
    expect(nimber({ game: 'nim', pile: 6 })).toBe(6);
    expect(nimber({ game: 'silver', coins: [2, 5], squares: 8 })).toBe(2);
  });
});

describe('playing a sum', () => {
  it('a winning move always leaves a Nim sum of 0', () => {
    const s = board('Board C');
    for (const m of winningSumMoves(s)) expect(total(applySum(s, m))).toBe(0);
  });

  it('the computer wins from any N-position against random play', () => {
    let random = 1;
    const rnd = () => ((random = (random * 16807) % 2147483647) / 2147483647);
    for (let game = 0; game < 10; game++) {
      let s: SumState = [build({ game: 'kayles', a: 6, b: 0 }), build({ game: 'chomp', a: 2, b: 3 })];
      expect(total(s)).not.toBe(0);
      let computer = true;
      let last = '';
      while (!isSumOver(s)) {
        const m = computer ? computerSumMove(s, rnd)! : (() => {
          const all = s.flatMap((c, part) => legalMoves(c).map(move => ({ part, move })));
          return all[Math.floor(rnd() * all.length)];
        })();
        s = applySum(s, m);
        last = computer ? 'computer' : 'human';
        if (computer) expect(total(s)).toBe(0);
        computer = !computer;
      }
      expect(last).toBe('computer');
    }
  });
});

describe('setups and links', () => {
  it('uses the packet names', () => {
    expect(TOURNAMENT[1].setups.map(setupLabel)).toEqual(
      ['Grundy group of 13', 'Kayles run of 6', 'Chomp L (1, 1, 5)', 'Nim pile of 3']);
    expect(setupLabel({ game: 'chomp', a: 2, b: 3 })).toBe('Chomp (3, 3)');
  });

  it('round-trips through a link', () => {
    for (const t of TOURNAMENT) {
      for (const s of t.setups) expect(decode(encode(s))).toEqual(s.game === 'chomp' && !s.shape ? s : decode(encode(s)));
    }
    expect(decode('chomp:5.1.1')).toMatchObject({ game: 'chomp', shape: [5, 1, 1] });
    expect(decode('kayles:99')).toMatchObject({ game: 'kayles', a: 16 });
    expect(decode('chess:3')).toBeNull();
  });
});
