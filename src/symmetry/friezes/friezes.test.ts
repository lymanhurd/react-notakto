import { describe, it, expect } from 'vitest'
import { FRIEZES, GROUPS, MOVES, answersFor, groupHint, groupOf, isSymmetry, type Frieze } from './friezes'

const byId = (id: string) => FRIEZES.find(f => f.id === id)!

describe('frieze symmetries', () => {
  it('puts the seven starter friezes in the seven different groups', () => {
    const groups = FRIEZES.map(f => [f.id, groupOf(f).id])
    expect(groups).toEqual([
      ['G', 'hop'], ['A', 'sidle'], ['B', 'jump'], ['H', 'spinning-jump'],
      ['N', 'spinning-hop'], ['Gg', 'step'], ['Aa', 'spinning-sidle'],
    ])
  })

  it('gives the seven groups seven different sets of answers', () => {
    const keys = GROUPS.map(g => JSON.stringify(g.answers))
    expect(new Set(keys).size).toBe(7)
  })

  it('always counts sliding by one repeat as a symmetry', () => {
    for (const f of FRIEZES) expect(isSymmetry(f, 'slide')).toBe(true)
  })

  it('tells apart the two families of mirrors and of half-turn centres', () => {
    // V Λ V Λ: mirrors through the letters, half-turn centres between them.
    const va = byId('Aa')
    expect([isSymmetry(va, 'vOn'), isSymmetry(va, 'vBetween')]).toEqual([true, false])
    expect([isSymmetry(va, 'rOn'), isSymmetry(va, 'rBetween')]).toEqual([false, true])
    // A A A: mirrors of both kinds.
    expect([isSymmetry(byId('A'), 'vOn'), isSymmetry(byId('A'), 'vBetween')]).toEqual([true, true])
  })

  it('does not count a glide by half a letter in B B B', () => {
    expect(isSymmetry(byId('B'), 'glide')).toBe(false)
    expect(isSymmetry(byId('Gg'), 'glide')).toBe(true)
  })

  it('works for any frieze of letters, such as b p b p made from turned letters', () => {
    // P and P turned upside down alternate: a half turn between them, nothing else.
    const f: Frieze = { id: 'x', name: 'P and turned P', spoken: '', motifs: [{ letter: 'P', o: 0 }, { letter: 'P', o: 3 }] }
    expect(answersFor(f)).toEqual({ h: false, v: false, r: true, g: false })
    expect(MOVES.filter(m => isSymmetry(f, m.id)).map(m => m.id)).toEqual(['slide', 'rBetween'])
  })

  it('hints at the question a wrong pick gets wrong', () => {
    const hop = GROUPS.find(g => g.id === 'hop')!
    expect(groupHint(byId('A'), hop)).toContain('vertical mirrors')
    const jump = GROUPS.find(g => g.id === 'jump')!
    expect(groupHint(byId('G'), jump)).toContain('needs a horizontal mirror')
  })
})
