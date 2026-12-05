import { describe, it, expect } from 'vitest'
import {
  complement, dependsOn, distinctEquivalents, evolve, initialRow, isAffine, isBijective, isLinear, isNeighborsOnly,
  isSurjective, linearFormula, mirror, nextEquivalent, representative, rerandomizeParity, step, toggleBit,
  usedPatterns, wolframClass, evolveWithFlips, toggleFlip, shortestOrphan, ringCollision,
} from './logic'
import { CATEGORIES } from './categories'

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

describe('which inputs and bits matter', () => {
  it('finds the 16 neighbors-only rules', () => {
    const rules = [...Array(256).keys()].filter(isNeighborsOnly)
    expect(rules).toEqual([0, 5, 10, 15, 80, 85, 90, 95, 160, 165, 170, 175, 240, 245, 250, 255])
    expect(dependsOn(90, 4)).toBe(true)
    expect(dependsOn(204, 4)).toBe(false)
  })

  it('lists only the patterns looked up while drawing', () => {
    // Rule 4 from one cell: the row never changes, so only 000, 001, 010 and 100 come up.
    const rows = evolve(4, initialRow(11, 'single', 0), 6)
    expect(usedPatterns(rows)).toBe(0b00010111)
    // The last row is never looked up.
    expect(usedPatterns(rows.slice(0, 1))).toBe(0)
  })

  it('flipping an unused bit leaves the picture alone, flipping a used one changes it', () => {
    const first = initialRow(51, 'single', 0)
    const rows = evolve(30, first, 26)
    const used = usedPatterns(rows)
    for (let p = 0; p < 8; p++) {
      const same = evolve(30 ^ (1 << p), first, 26).every((row, t) => row.every((v, i) => v === rows[t][i]))
      expect(same).toBe(!(used & (1 << p)))
    }
  })

  it('re-randomizing one parity never changes the other half of a neighbors-only rule', () => {
    const first = initialRow(40, 'random', 7)
    const before = evolve(90, first, 30)
    const after = evolve(90, rerandomizeParity(first, 1, 99), 30)
    for (let t = 0; t < 30; t++) for (let x = t % 2; x < 40; x += 2) expect(after[t][x]).toBe(before[t][x])
    expect(after.some((row, t) => row.some((v, x) => v !== before[t][x]))).toBe(true)
  })
})

describe('Wolfram classes', () => {
  it('covers the 88 essentially different rules', () => {
    const reps = new Set([...Array(256).keys()].map(representative))
    expect(reps.size).toBe(88)
    const counts = [1, 2, 3, 4].map(c => [...reps].filter(r => wolframClass(r) === c).length)
    expect(counts).toEqual([8, 65, 11, 4])
  })

  it('gives relatives the same class', () => {
    expect([30, 86, 135, 149].map(wolframClass)).toEqual([3, 3, 3, 3])
    expect([110, 124, 137, 193].map(wolframClass)).toEqual([4, 4, 4, 4])
    expect(wolframClass(0)).toBe(1)
    expect(wolframClass(108)).toBe(2)
  })
})

describe('category examples', () => {
  it('every example rule belongs to its category', () => {
    for (const c of CATEGORIES) for (const r of c.examples) expect([c.id, r, c.applies(r)]).toEqual([c.id, r, true])
  })
})

describe('flipping cells by hand', () => {
  it('flips a cell and recomputes everything below it', () => {
    const first = initialRow(21, 'single', 0)
    const plain = evolve(90, first, 8)
    const flipped = evolveWithFlips(90, first, 8, [[3, 4]])
    for (let t = 0; t < 3; t++) expect(flipped[t]).toEqual(plain[t])
    expect(flipped[3][4]).toBe(plain[3][4] ^ 1)
    // Rule 90 is linear, so the difference is rule 90 run from that one cell.
    const diff = flipped.map((row, t) => row.map((v, x) => v ^ plain[t][x]))
    const fromOne = evolve(90, Uint8Array.from({ length: 21 }, (_, x) => (x === 4 ? 1 : 0)), 5)
    for (let t = 3; t < 8; t++) expect(diff[t]).toEqual(fromOne[t - 3])
    expect(first).toEqual(initialRow(21, 'single', 0))
  })

  it('ignores flips outside the picture and toggles flips off again', () => {
    const first = initialRow(9, 'single', 0)
    expect(evolveWithFlips(30, first, 4, [[9, 1], [1, 20]])).toEqual(evolve(30, first, 4))
    expect(toggleFlip(toggleFlip([], 2, 3), 2, 3)).toEqual([])
  })
})

describe('surjectivity and injectivity tests for the elementary rules', () => {
  const rules = [...Array(256).keys()]

  it('finds a Garden of Eden segment exactly for the non-surjective rules', () => {
    for (const r of rules) expect(shortestOrphan(r) === null).toBe(isSurjective(r))
    expect(shortestOrphan(110)).toBe('01010')
  })

  it('needs segments of length 9 and no longer', () => {
    const lengths = rules.map(r => shortestOrphan(r)?.length ?? 0)
    expect(Math.max(...lengths)).toBe(9)
    expect(rules.filter(r => lengths[r] === 9)).toEqual([37, 91, 164, 218])
  })

  it('finds two rows with the same image on a ring of at most 4 cells exactly for the non-bijective rules', () => {
    const sizes = rules.map(r => ringCollision(r)?.[0].length ?? 0)
    for (const r of rules) expect(sizes[r] === 0).toBe(isBijective(r))
    expect(Math.max(...sizes)).toBe(4)
  })
})
