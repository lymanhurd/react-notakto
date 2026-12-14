import { describe, it, expect } from 'vitest'
import {
  FRIEZES, GROUPS, PART_ONE, PART_TWO, allMoves, answersFor, findingFor, groupHint, groupOf, isSymmetry, moveKey, stillPossible, type Frieze,
} from './friezes'

const byId = (id: string) => FRIEZES.find(f => f.id === id)!

describe('frieze symmetries', () => {
  it('puts the seven starter friezes in the seven different groups', () => {
    const groups = FRIEZES.slice(0, 7).map(f => [f.id, groupOf(f).id])
    expect(groups).toEqual([
      ['G', 'hop'], ['A', 'sidle'], ['B', 'jump'], ['H', 'spinning-jump'],
      ['N', 'spinning-hop'], ['Ff', 'step'], ['Aa', 'spinning-sidle'],
    ])
  })

  it('gives each Greek border the group worked out by hand', () => {
    const expected: Record<string, string> = {
      'o-wave': 'hop', 'o-key': 'hop', 'o-egg': 'sidle', 'o-anthemion': 'sidle', 'o-laurel': 'jump', 'o-volute': 'jump',
      'o-sspiral': 'spinning-hop', 'o-keyturn': 'spinning-hop', 'o-bead': 'spinning-jump', 'o-ring': 'spinning-jump',
      'o-olive': 'step', 'o-keyflip': 'step', 'o-sine': 'spinning-sidle', 'o-zigzag': 'spinning-sidle',
      'o-fret': 'spinning-sidle', 'o-key4': 'spinning-sidle',
    }
    expect(Object.fromEntries(FRIEZES.slice(7).map(f => [f.id, groupOf(f).id]))).toEqual(expected)
  })

  it('gives each frieze its shortest repeat, so "half a repeat" means what it says', () => {
    for (const f of FRIEZES) {
      const p = f.motifs.length
      for (let q = 1; q < p; q++) {
        const repeats = f.motifs.every((m, k) => { const n = f.motifs[(k + q) % p]; return n.letter === m.letter && n.o === m.o })
        expect(repeats, `${f.id} repeats every ${q}`).toBe(false)
      }
    }
  })

  it('keeps every part 1 strip in a part 1 group, and gives every new part 2 strip a glide', () => {
    for (const f of PART_ONE.friezes) {
      expect(answersFor(f).g, f.id).toBe(false)
      expect(PART_ONE.groups.map(g => g.id)).toContain(groupOf(f).id)
    }
    for (const f of PART_TWO.friezes.slice(0, 8)) expect(answersFor(f).g, f.id).toBe(true)
    expect(PART_TWO.rows.slice(0, 2).flatMap(r => r.ids)).toHaveLength(8)
    // Each group in part 1, and each glide group in part 2, has at least three patterns to practise on.
    const count = (fs: Frieze[], id: string) => fs.filter(f => groupOf(f).id === id).length
    for (const g of PART_ONE.groups) expect(count(PART_ONE.friezes, g.id), g.id).toBeGreaterThanOrEqual(3)
    for (const id of ['step', 'spinning-sidle']) expect(count(PART_TWO.friezes, id), id).toBeGreaterThanOrEqual(3)
  })

  it("draws Conway's footprints for each group with exactly that group's symmetries", () => {
    for (const g of GROUPS) {
      const f: Frieze = { id: g.id, name: '', spoken: '', motifs: g.footprints }
      expect(groupOf(f).id).toBe(g.id)
    }
  })

  it('gives the seven groups seven different sets of answers', () => {
    expect(new Set(GROUPS.map(g => JSON.stringify(g.answers))).size).toBe(7)
  })

  it('always counts sliding by one repeat as a symmetry', () => {
    for (const f of FRIEZES) expect(isSymmetry(f, { kind: 'slide' })).toBe(true)
  })

  it('places mirrors and centres anywhere: through a letter or between two', () => {
    // V Λ V Λ (cells 0, 2, … are A; 1, 3, … upside-down A): mirrors through every letter, centres in every gap.
    const va = byId('Aa')
    expect([0, 0.5, 1, 1.5, 4].map(at => isSymmetry(va, { kind: 'v', at }))).toEqual([true, false, true, false, true])
    expect([0, 0.5, 1, 1.5, 4.5].map(at => isSymmetry(va, { kind: 'r', at }))).toEqual([false, true, false, true, true])
    // A A A: mirrors of both kinds.
    expect([0, 0.5].map(at => isSymmetry(byId('A'), { kind: 'v', at }))).toEqual([true, true])
  })

  it('does not count a glide by half a letter in B B B', () => {
    expect(isSymmetry(byId('B'), { kind: 'glide' })).toBe(false)
    expect(isSymmetry(byId('Ff'), { kind: 'glide' })).toBe(true)
  })

  it('works for any frieze of letters, such as P alternating with P turned upside down', () => {
    const f: Frieze = { id: 'x', name: 'P and turned P', spoken: '', motifs: [{ letter: 'P', o: 0 }, { letter: 'P', o: 3 }] }
    expect(answersFor(f)).toEqual({ h: false, v: false, r: true, g: false })
    expect(allMoves(f).filter(m => isSymmetry(f, m))).toEqual([{ kind: 'slide' }, { kind: 'r', at: 0.5 }])
  })

  it('says "no" only once every kind of place has been tried', () => {
    const f = byId('Ff')
    const tried = new Set([moveKey(f, { kind: 'v', at: 4 }), moveKey(f, { kind: 'v', at: 5 })])
    expect(findingFor(f, 'v', tried)).toBe('unknown')
    tried.add(moveKey(f, { kind: 'v', at: 7.5 }))
    expect(findingFor(f, 'v', tried)).toBe('no')
    // Places half a repeat apart count as the same place.
    expect(moveKey(f, { kind: 'r', at: 1 })).toBe(moveKey(f, { kind: 'r', at: 2 }))
    // With one repeated letter, one mirror settles it.
    const g = byId('G')
    expect(findingFor(g, 'v', new Set([moveKey(g, { kind: 'v', at: 4.5 })]))).toBe('no')
  })

  it('treats places half a repeat apart alike, so one try per kind is enough', () => {
    for (const f of FRIEZES) {
      const p = f.motifs.length
      for (const kind of ['v', 'r'] as const) for (let h = -4; h < 8; h++) {
        expect(isSymmetry(f, { kind, at: h / 2 }), `${f.id} ${kind} ${h / 2}`).toBe(isSymmetry(f, { kind, at: h / 2 + p / 2 }))
      }
    }
  })

  it('rules out the groups that disagree with what has been found', () => {
    const found = { h: 'unknown', v: 'unknown', r: 'yes', g: 'unknown' } as const
    expect(GROUPS.filter(g => stillPossible(g, found)).map(g => g.id)).toEqual(['spinning-hop', 'spinning-sidle', 'spinning-jump'])
  })

  it('hints at the question a wrong pick gets wrong', () => {
    const hop = GROUPS.find(g => g.id === 'hop')!
    expect(groupHint(byId('A'), hop)).toContain('vertical mirrors')
    const jump = GROUPS.find(g => g.id === 'jump')!
    expect(groupHint(byId('G'), jump)).toContain('needs a horizontal mirror')
  })
})
