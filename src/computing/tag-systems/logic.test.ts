import { describe, it, expect } from 'vitest'
import {
  COLLATZ, CYCLE, DOUBLING, HALTING, POST, PRESETS, SHORT, type TagSystem, collatzShortcut, haltReason, repeatedSymbol,
  ruleMap, runToEnd, step, validate,
} from './logic'

describe('tag systems', () => {
  it('reports symbols that have no rule', () => {
    expect(validate(POST, '1012')).toEqual(['This symbol has no rule: 2.'])
    expect(validate(HALTING, 'baa')).toEqual([])
    expect(validate({ ...POST, rules: [] }, '')).toContain('Add at least one rule.')
  })

  it("takes one step of Post's system", () => {
    expect(step(POST, ruleMap(POST), '10010')).toBe('101101')
    expect(step(POST, ruleMap(POST), '00')).toBeNull()
  })

  it('has two conventions for a word that is too short', () => {
    expect(haltReason({ ...POST, stop: 'lt' }, '100')).toBeNull()
    expect(haltReason({ ...POST, stop: 'le' }, '100')).toBe('length')
    expect(haltReason({ ...POST, stop: 'lt' }, '10')).toBe('length')
    expect(haltReason(HALTING, 'Hcc')).toBe('symbol')
  })

  it('runs the Collatz system like the 3N+1 shortcut', () => {
    const rules = ruleMap(COLLATZ)
    let word = 'aaa'
    const numbers = [3]
    while (word.length >= 2) {
      word = step(COLLATZ, rules, word)!
      if (repeatedSymbol(word) === 'a') numbers.push(word.length)
    }
    expect(numbers).toEqual(collatzShortcut(3))
    expect(numbers).toEqual([3, 5, 8, 4, 2, 1])
    expect(runToEnd(COLLATZ, 'a'.repeat(27))).toEqual({ kind: 'halt', steps: 40656, word: 'a' })
  })

  it('gives each example the outcome its description promises', () => {
    expect(runToEnd(SHORT, 'aaab')).toEqual({ kind: 'halt', steps: 23, word: 'bb' })
    expect(runToEnd(HALTING, 'baa')).toEqual({ kind: 'halt', steps: 5, word: 'Hcccccca' })
    expect(runToEnd(CYCLE, 'aaab')).toMatchObject({ kind: 'cycle', start: 8, period: 12 })
    expect(runToEnd(POST, '100100100000')).toEqual({ kind: 'halt', steps: 418, word: '00' })
    expect(runToEnd(COLLATZ, 'aaa')).toEqual({ kind: 'halt', steps: 24, word: 'a' })
    expect(runToEnd(DOUBLING, 'aaaa', undefined, 100_000)).toMatchObject({ kind: 'limit', reason: 'length' })
    expect(PRESETS.map(p => p.kind)).toEqual(['halt', 'halt', 'cycle', 'grow', 'open', 'open'])
  })

  it('doubles the Grows forever word every two rounds', () => {
    const rules = ruleMap(DOUBLING)
    let word = 'aaaa'
    for (let round = 0; round < 6; round++) {
      // k steps read the k symbols in the even places: 2k a's give 2k b's, and 2k b's give 4k a's.
      const k = word.length / 2
      const expected = round % 2 === 0 ? 'b'.repeat(2 * k) : 'a'.repeat(4 * k)
      for (let i = 0; i < k; i++) word = step(DOUBLING, rules, word)!
      expect(word).toBe(expected)
    }
  })

  it("finds how Post's other starting words end", () => {
    expect(runToEnd(POST, '100000')).toMatchObject({ kind: 'cycle', start: 17, period: 6 })
    expect(runToEnd(POST, '100100100000100000')).toMatchObject({ kind: 'cycle', start: 2141, period: 28 })
    expect(runToEnd(POST, '100100100100100100000100000')).toMatchObject({ kind: 'cycle', start: 24560, period: 6 })
  })

  it('gives up at the step limit', () => {
    const grow: TagSystem = { m: 1, rules: [['a', 'aa']], halt: '', stop: 'lt' }
    expect(runToEnd(grow, 'a', 1000)).toEqual({ kind: 'limit', steps: 1000, length: 1001, reason: 'steps' })
  })
})
