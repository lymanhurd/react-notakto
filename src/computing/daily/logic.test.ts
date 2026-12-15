import { describe, it, expect } from 'vitest';
import { addDays } from '../../daily/logic';
import { wolframClass } from '../cellular-automata/logic';
import { runToEnd as tagRunToEnd } from '../tag-systems/logic';
import { runToEnd as tmRunToEnd } from '../turing-machines/logic';
import {
  CLASS_RULES, cPuzzleFor, caRuleRows, collatzPath, collatzSteps, FIRST_DAY, isCorrect, kindFor, tagRun, tagStep,
} from './logic';
import type { CPuzzle } from './logic';

const days = (n: number) => Array.from({ length: n }, (_, i) => addDays(FIRST_DAY, i));

describe('computing puzzle of the day', () => {
  it('gives each weekday its own kind', () => {
    expect(kindFor('2026-12-14')).toBe('ca-class'); // Monday
    expect(kindFor('2026-12-15')).toBe('collatz');
    expect(kindFor('2026-12-16')).toBe('tag');
    expect(kindFor('2026-12-17')).toBe('ca-rule');
    expect(kindFor('2026-12-18')).toBe('tm'); // Friday
  });

  it('numbers puzzles from the first day', () => {
    expect(cPuzzleFor(FIRST_DAY).number).toBe(1);
    expect(cPuzzleFor(addDays(FIRST_DAY, 9)).number).toBe(10);
    expect(FIRST_DAY).toBe('2026-12-14');
  });

  it('gives the same puzzle for the same date', () => {
    expect(cPuzzleFor('2027-01-05')).toEqual(cPuzzleFor('2027-01-05'));
  });

  it('keeps the class lists true to the lesson', () => {
    for (const cls of [1, 2, 3, 4] as const) {
      for (const rule of CLASS_RULES[cls]) expect(wolframClass(rule)).toBe(cls);
    }
  });

  const puzzles: CPuzzle[] = days(400).map(cPuzzleFor);

  it('gives every kind a sound answer for a year of days', () => {
    for (const p of puzzles) {
      switch (p.kind) {
        case 'ca-class':
          expect(wolframClass(p.rule)).toBe(p.answer);
          break;
        case 'ca-rule': {
          // Every neighborhood appears in the first row, so only one rule draws these rows.
          const rows = caRuleRows(p);
          const fits = Array.from({ length: 256 }, (_, r) => r).filter(r => {
            const n = rows[0].length;
            return rows.slice(1).every((row, t) => row.every((v, i) => {
              const prev = rows[t];
              return v === ((r >> ((prev[(i + n - 1) % n] << 2) | (prev[i] << 1) | prev[(i + 1) % n])) & 1);
            }));
          });
          expect(fits).toEqual([p.rule]);
          expect(isCorrect(p, p.rule)).toBe(true);
          break;
        }
        case 'collatz':
          if (p.question === 'steps') expect(collatzSteps(p.starts[0])).toBe(p.answer);
          if (p.question === 'peak') expect(Math.max(...collatzPath(p.starts[0]))).toBe(p.answer);
          if (p.question === 'longest') {
            const best = p.starts.filter(n => collatzSteps(n) >= collatzSteps(p.answer));
            expect(best).toEqual([p.answer]);
          }
          break;
        case 'tag': {
          const outcome = tagRunToEnd({ m: 2, rules: p.rules, halt: '' }, p.word, 1000);
          if (p.question === 'halt') expect(outcome).toMatchObject({ kind: 'halt', steps: p.answer });
          else expect(outcome).toMatchObject({ kind: 'cycle', start: p.cycleStart, period: p.answer });
          break;
        }
        case 'tm': {
          const outcome = tmRunToEnd(p.machine);
          expect(outcome.kind).toBe('halt');
          expect(p.question === 'steps' ? outcome.steps : outcome.ones).toBe(p.answer);
          break;
        }
      }
    }
  });

  it('uses every kind and question', () => {
    const seen = new Set(puzzles.map(p => ('question' in p ? `${p.kind}:${p.question}` : p.kind)));
    expect([...seen].sort()).toEqual([
      'ca-class', 'ca-rule', 'collatz:longest', 'collatz:peak', 'collatz:steps',
      'tag:cycle', 'tag:halt', 'tm:ones', 'tm:steps',
    ]);
    const classes = new Set(puzzles.flatMap(p => (p.kind === 'ca-class' ? [p.answer] : [])));
    expect([...classes].sort()).toEqual([1, 2, 3, 4]);
  });

  it('halts a tag word with fewer than 2 symbols', () => {
    expect(tagStep([['a', 'bb'], ['b', 'a']], 'a')).toBeNull();
    expect(tagStep([['a', 'bb'], ['b', 'a']], 'aba')).toBe('abb');
    expect(tagRun([['a', 'ab'], ['b', 'a']], 'ab')).toMatchObject({ end: 'cycle', cycleStart: 0 });
  });
});
