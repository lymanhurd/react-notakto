import { describe, it, expect } from 'vitest'
import {
  complement, distinctEquivalents, evolve, initialRow, isAffine, isBijective, isLinear, isSurjective,
  linearFormula, mirror, nextEquivalent, step, toggleBit,
} from './logic'

const rules = [...Array(256).keys()]
const rowString = (row: Uint8Array) => [...row].join('')

describe('elementary cellular automata', () => {
  it('rule 90 from one cell draws the Sierpinski triangle', () => {
    const rows = evolve(90, initialRow(9, 'single', 0), 4).map(rowString)
    expect(rows).toEqual(['000010000', '000101000', '001000100', '010101010'])
  })

  it('wraps around at the edges', () => {
    expect(rowString(step(170, Uint8Array.from([1, 0, 0, 0])))).toBe('0001') // rule 170 copies the right neighbor
  })

  it('reproduces a random start from its seed', () => {
    expect(rowString(initialRow(50, 'random', 1234))).toBe(rowString(initialRow(50, 'random', 1234)))
    expect(rowString(initialRow(50, 'random', 1234))).not.toBe(rowString(initialRow(50, 'random', 1235)))
  })

  it('toggles one bit of the rule', () => {
    expect(toggleBit(30, 0)).toBe(31)
    expect(toggleBit(30, 7)).toBe(158)
  })

  it('knows the textbook relatives of rule 30 and rule 110', () => {
    expect(mirror(30)).toBe(86)
    expect(complement(30)).toBe(135)
    expect(mirror(complement(30))).toBe(149)
    expect(distinctEquivalents(110)).toEqual([110, 124, 137, 193])
  })

  it('mirror and complement are involutions that commute', () => {
    for (const r of rules) {
      expect(mirror(mirror(r))).toBe(r)
      expect(complement(complement(r))).toBe(r)
      expect(mirror(complement(r))).toBe(complement(mirror(r)))
    }
  })

  it('splits the 256 rules into the 88 classic equivalence classes', () => {
    const classes = new Set(rules.map(r => Math.min(...distinctEquivalents(r))))
    expect(classes.size).toBe(88)
  })

  it('cycles through only the distinct relatives', () => {
    expect(distinctEquivalents(90)).toEqual([90, 165])
    expect(nextEquivalent(90)).toBe(165)
    expect(nextEquivalent(165)).toBe(90)
    expect(nextEquivalent(150)).toBe(150) // rule 150 is its own mirror and complement
    expect(distinctEquivalents(60)).toEqual([60, 102, 195, 153])
  })

  it('finds the linear and affine rules', () => {
    expect(rules.filter(isLinear)).toEqual([0, 60, 90, 102, 150, 170, 204, 240])
    expect(rules.filter(isAffine)).toHaveLength(16)
    expect(linearFormula(90)).toBe('left XOR right')
    expect(linearFormula(105)).toBe('NOT (left XOR self XOR right)')
    expect(linearFormula(51)).toBe('NOT self')
    expect(linearFormula(30)).toBeNull()
  })

  it('finds the bijective rules: shifts, identity and their complements', () => {
    expect(rules.filter(isBijective)).toEqual([15, 51, 85, 170, 204, 240])
  })

  it('finds the surjective rules', () => {
    const surjective = rules.filter(isSurjective)
    expect(surjective).toEqual([
      15, 30, 45, 51, 60, 75, 85, 86, 89, 90, 101, 102, 105, 106, 120,
      135, 149, 150, 153, 154, 165, 166, 169, 170, 180, 195, 204, 210, 225, 240,
    ])
    for (const r of [15, 30, 45, 60, 90, 105, 150, 170, 204]) expect(surjective).toContain(r)
    for (const r of [0, 18, 54, 110, 126, 255]) expect(surjective).not.toContain(r)
    // Every bijective and every affine non-constant rule is surjective.
    for (const r of rules.filter(isBijective)) expect(isSurjective(r)).toBe(true)
    for (const r of rules.filter(isAffine).filter(r => r !== 0 && r !== 255)) expect(isSurjective(r)).toBe(true)
    // The surjective rules are closed under mirror and complement.
    for (const r of surjective) {
      expect(isSurjective(mirror(r))).toBe(true)
      expect(isSurjective(complement(r))).toBe(true)
    }
  })
})
