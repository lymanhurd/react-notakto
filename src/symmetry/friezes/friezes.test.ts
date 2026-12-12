import { describe, it, expect } from 'vitest'
import {
  FRIEZES, GROUPS, allMoves, answersFor, findingFor, groupHint, groupOf, isSymmetry, moveKey, stillPossible, type Frieze,
} from './friezes'

const byId = (id: string) => FRIEZES.find(f => f.id === id)!

describe('frieze symmetries', () => {
  it('puts the seven starter friezes in the seven different groups', () => {
    const groups = FRIEZES.map(f => [f.id, groupOf(f).id])
    expect(groups).toEqual([
      ['G', 'hop'], ['A', 'sidle'], ['B', 'jump'], ['H', 'spinning-jump'],
      ['N', 'spinning-hop'], ['Ff', 'step'], ['Aa', 'spinning-sidle'],
    ])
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
