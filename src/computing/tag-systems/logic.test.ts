import { describe, it, expect } from 'vitest'
import { COLLATZ, HALTING, POST, collatzShortcut, parseRules, repeatedSymbol, ruleMap, runToEnd, step, validate } from './logic'

describe('tag systems', () => {
  it('reads rules in several notations', () => {
    expect(parseRules('a -> bc\nb → a, c: aaa\nd =')).toEqual({
      rules: [['a', 'bc'], ['b', 'a'], ['c', 'aaa'], ['d', '']],
      errors: [],
    })
    expect(parseRules('ab -> c').errors).toHaveLength(1)
    expect(parseRules('a -> b\na -> c').errors).toEqual(['a has two rules.'])
  })

  it('reports symbols that have no rule', () => {
    expect(validate(POST, '1012')).toEqual(['This symbol has no rule: 2.'])
    expect(validate(HALTING, 'baa')).toEqual([])
  })

  it('takes one step of Post\'s system', () => {
    expect(step(POST, ruleMap(POST), '10010')).toBe('101101')
    expect(step(POST, ruleMap(POST), '00')).toBeNull()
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

  it('stops at the halting symbol', () => {
    expect(runToEnd(HALTING, 'baa')).toEqual({ kind: 'halt', steps: 5, word: 'Hcccccca' })
  })

  it("finds how Post's system ends", () => {
    expect(runToEnd(POST, '100100100000')).toEqual({ kind: 'halt', steps: 418, word: '00' })
    expect(runToEnd(POST, '100000')).toMatchObject({ kind: 'cycle', start: 17, period: 6 })
    expect(runToEnd(POST, '100100100000100000')).toMatchObject({ kind: 'cycle', start: 2141, period: 28 })
  })

  it('gives up at the step limit', () => {
    const grow = { m: 1, rules: [['a', 'aa']] as [string, string][], halt: '' }
    expect(runToEnd(grow, 'a', 1000)).toEqual({ kind: 'limit', steps: 1000, length: 1001 })
  })
})
