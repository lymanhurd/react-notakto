import { describe, it, expect } from 'vitest'
import {
  ALL_PRESETS, PRESETS, RECORDS, SKELET_PRESETS, START, Runner, configKey, configRunsAway, parseCode, presetMachine, randomMachine,
  resize, runToEnd, step, toCode, validate, type Config, type Machine,
} from './logic'

const machine = (code: string) => {
  const parsed = parseCode(code)
  if ('error' in parsed) throw new Error(parsed.error)
  return parsed.machine
}

/** Step by step until it halts (or the limit). */
function trace(m: Machine, limit = 10_000): Config[] {
  const out = [START]
  for (let i = 0; i < limit; i++) {
    const next = step(m, out[out.length - 1])
    if (!next) break
    out.push(next)
  }
  return out
}

describe('Turing machine logic', () => {
  it('reads and writes the standard machine code', () => {
    const m = machine('1RB1LB_1LA1RZ')
    expect(m.states).toBe(2)
    expect(m.rules[0]).toEqual({ write: 1, move: 'R', next: 2 })
    expect(m.rules[3]).toEqual({ write: 1, move: 'R', next: 0 })
    expect(toCode(m)).toBe('1RB1LB_1LA1RZ')
    expect(toCode(machine('1ra---'))).toBe('1RA1RZ')
    expect(toCode(machine('1RB1LH_1LA1RB'))).toBe('1RB1LZ_1LA1RB')
    expect(parseCode('1RB1L')).toHaveProperty('error')
    expect(parseCode('1XB1LB')).toHaveProperty('error')
    // Codes the table couldn't run are refused too.
    expect(parseCode('1RB1LB')).toEqual({ error: 'The rule for state A reading 0 goes to state B, but there is only state A.' })
    expect(parseCode('1RB1LB_1LA1RB')).toEqual({ error: 'No rule goes to Z (halt), so this machine could never halt. Make at least one rule halt.' })
  })

  it('refuses a table with no rule that goes to state 0', () => {
    expect(validate({ states: 2, rules: machine('1RB1LB_1LA1RZ').rules.map(r => ({ ...r, next: r.next || 1 })) })).toEqual([
      'No rule goes to Z (halt), so this machine could never halt. Make at least one rule halt.',
    ])
    expect(validate(machine('1RB1LB_1LA1RZ'))).toEqual([])
  })

  it('flags a rule that goes to a state that no longer exists', () => {
    const m = resize(machine('1RB1LC_1LA1RZ_1RA1RA'), 2)
    expect(validate(m)[0]).toMatch(/goes to state C, but there are only states A to B/)
  })

  it.each(RECORDS.filter(r => r.n <= 4))('the $n-state champions reach BB($n) = $steps and Σ($n) = $ones', ({ n, steps, ones }) => {
    const champs = PRESETS.filter(p => p.kind === 'record' && presetMachine(p).states === n).map(presetMachine)
    const runs = champs.map(m => trace(m)).map(t => t[t.length - 1]).map((c, i) => ({ c, steps: trace(champs[i]).length - 1 }))
    expect(runs.every(r => r.c.state === 0)).toBe(true)
    expect(Math.max(...runs.map(r => r.steps))).toBe(steps)
    expect(Math.max(...runs.map(r => r.c.ones))).toBe(ones)
  })

  it('the 3-state records belong to different machines', () => {
    const steps = trace(presetMachine(PRESETS.find(p => p.id === 'bb3-steps')!))
    const ones = trace(presetMachine(PRESETS.find(p => p.id === 'bb3-ones')!))
    expect([steps.length - 1, steps[steps.length - 1].ones]).toEqual([21, 5])
    expect([ones.length - 1, ones[ones.length - 1].ones]).toEqual([14, 6])
  })

  it('step by step and the fast runner agree', () => {
    for (const p of PRESETS.filter(p => p.id !== 'bb5' && p.kind === 'record')) {
      const t = trace(presetMachine(p))
      expect(runToEnd(presetMachine(p))).toEqual({ kind: 'halt', steps: t.length - 1, ones: t[t.length - 1].ones })
    }
  })

  it('runs the 5-state champion to 47,176,870 steps and 4,098 ones', () => {
    expect(runToEnd(presetMachine(PRESETS.find(p => p.id === 'bb5')!))).toEqual({ kind: 'halt', steps: 47_176_870, ones: 4098 })
  }, 30_000)

  it("has Skelet's 43 machines, each a 5-state machine with one halting rule", () => {
    expect(SKELET_PRESETS.map(p => p.name)).toEqual(Array.from({ length: 43 }, (_, i) => `#${i + 1}`))
    expect(new Set(ALL_PRESETS.map(p => p.id)).size).toBe(ALL_PRESETS.length)
    expect(new Set(ALL_PRESETS.map(p => toCode(presetMachine(p)))).size).toBe(ALL_PRESETS.length)
    for (const p of SKELET_PRESETS) {
      const m = presetMachine(p)
      expect(m.states).toBe(5)
      expect(m.rules.filter(r => r.next === 0)).toHaveLength(1)
      expect(p.kind).toBe('hard')
    }
    // Spot checks against bbchallenge.org/skelet.
    expect(SKELET_PRESETS[0].code).toBe('1LC1LE_---1LD_1RD0LD_1LA1RE_0LB0RC')
    expect(SKELET_PRESETS[16].code).toBe('1LB---_0RC1LE_0RD1RC_1LA1RB_0LB0LA')
    expect(SKELET_PRESETS[42].code).toBe('1LB0RA_0LC---_1RC1LD_1LE1RA_0LB0RD')
  })

  it('runs Skelet #1 and #17 past BB(5), so they never halt', () => {
    // All 43 do (checked once, about 0.4 s each); two keep the test quick.
    for (const p of [SKELET_PRESETS[0], SKELET_PRESETS[16]]) {
      expect(runToEnd(presetMachine(p))).toMatchObject({ kind: 'record', steps: 47_176_871, record: 47_176_870 })
    }
  }, 30_000)

  it('spots a machine that runs off into blank tape', () => {
    const m = presetMachine(PRESETS.find(p => p.id === 'forever')!)
    expect(configRunsAway(m, START)).toBe('R')
    expect(runToEnd(m)).toMatchObject({ kind: 'away', dir: 'R' })
    // Two states taking turns moving left.
    expect(runToEnd(machine('1LB1RZ_0LA1RZ'))).toMatchObject({ kind: 'away', dir: 'L' })
    // Not when a rule turns back.
    expect(configRunsAway(machine('1RB1LB_1LA1RZ'), START)).toBeNull()
  })

  it('knows a machine that outlasts the record can never halt', () => {
    // Bounces between two cells forever.
    const out = runToEnd(machine('1RB1RB_0LA1RZ'))
    expect(out).toEqual({ kind: 'record', steps: 7, ones: expect.any(Number), record: 6 })
  })

  it('spots a repeat up to a shift', () => {
    const t = trace(machine('1RB1RB_0LA1RZ'), 6)
    const keys = t.map(configKey)
    expect(new Set(keys).size).toBeLessThan(keys.length)
  })

  it('makes random machines with exactly one halting rule', () => {
    let seed = 1
    const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    for (let n = 1; n <= 6; n++) {
      const m = randomMachine(n, random)
      expect(m.rules.filter(r => r.next === 0)).toHaveLength(1)
      expect(validate(m)).toEqual([])
    }
  })

  it('samples the 1s for the chart, thinning them on long runs', () => {
    const m = presetMachine(PRESETS.find(p => p.id === 'bb4')!)
    const r = new Runner(m)
    while (!r.advance(10)) { /* run */ }
    const t = trace(m)
    expect(r.points()).toEqual(t.map((c, i) => [i, c.ones]))
    const big = new Runner(presetMachine(PRESETS.find(p => p.id === 'bb5')!))
    big.advance(100_000)
    const pts = big.points()
    expect(pts.length).toBeLessThanOrEqual(2 * Runner.MAX_SAMPLES + 1)
    expect(pts[pts.length - 1]).toEqual([100_000, big.ones])
  })

  it('carries on from a snapshot', () => {
    const m = presetMachine(PRESETS.find(p => p.id === 'bb4')!)
    const t = trace(m)
    const r = new Runner(m, t[50], 50)
    let out = null
    while (!out) out = r.advance(1000)
    expect(out).toEqual({ kind: 'halt', steps: 107, ones: 13 })
  })
})
