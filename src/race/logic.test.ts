import { describe, it, expect } from 'vitest'
import {
  applyMove, clampRules, computerMove, isGameOver, isLegal, isSafe, isWinning, legalMoves, safeNumbers, start, total,
  winningMove,
} from './logic'
import type { Race } from './logic'

/** Brute force: can the player to move force a win from this total? */
function solve(target: number, max: number, t: number, memo = new Map<number, boolean>()): boolean {
  if (t === target) return false
  const known = memo.get(t)
  if (known !== undefined) return known
  let win = false
  for (let a = 1; a <= max && t + a <= target; a++) if (!solve(target, max, t + a, memo)) win = true
  memo.set(t, win)
  return win
}

const at = (target: number, max: number, said: number[]): Race => ({ target, max, said })

describe('Race to 21 logic', () => {
  it('has the classic safe numbers 1, 5, 9, 13, 17, 21', () => {
    expect(safeNumbers({ target: 21, max: 3 })).toEqual([1, 5, 9, 13, 17, 21])
    expect(safeNumbers({ target: 20, max: 3 })).toEqual([0, 4, 8, 12, 16, 20])
  })

  it('agrees with a brute-force search for every race offered', () => {
    for (let target = 5; target <= 50; target++) {
      for (let max = 2; max <= Math.min(6, target - 1); max++) {
        for (let t = 0; t <= target; t++) {
          const race = at(target, max, t === 0 ? [] : [t])
          expect(isWinning(race), `${target}/${max} at ${t}`).toBe(solve(target, max, t))
        }
      }
    }
  })

  it('never passes the target', () => {
    const race = at(21, 3, [19])
    expect(legalMoves(race)).toEqual([1, 2])
    expect(isLegal(race, 3)).toBe(false)
    expect(() => applyMove(race, 3)).toThrow()
    expect(isGameOver(applyMove(race, 2))).toBe(true)
  })

  it('finds the move to the next safe number', () => {
    expect(winningMove(start({ target: 21, max: 3 }))).toBe(1)
    expect(winningMove(at(21, 3, [6]))).toBe(3)
    expect(winningMove(at(21, 3, [9]))).toBeNull()
    expect(isSafe({ target: 21, max: 3 }, 9)).toBe(true)
  })

  it('the computer wins from an unsafe total and plays legally from a safe one', () => {
    const race = applyMove(start({ target: 21, max: 3 }), 2)
    expect(total(applyMove(race, computerMove(race)!))).toBe(5)
    const safe = at(21, 3, [9])
    for (const r of [0, 0.5, 0.99]) expect(legalMoves(safe)).toContain(computerMove(safe, () => r))
    expect(computerMove(at(21, 3, [21]))).toBeNull()
  })

  it('keeps the rules in range', () => {
    expect(clampRules({ target: 3, max: 9 })).toEqual({ target: 5, max: 4 })
    expect(clampRules({ target: 99, max: 1 })).toEqual({ target: 50, max: 2 })
  })
})
