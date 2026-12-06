import { describe, it, expect } from 'vitest'
import { cycleFrom, dropsBelow, formatNumber, next, parseStart, peak, runToEnd, stepsUpTo } from './logic'

describe('Collatz logic', () => {
  it('takes single steps', () => {
    expect(next(6n, 'standard')).toBe(3n)
    expect(next(3n, 'standard')).toBe(10n)
    expect(next(3n, 'shortcut')).toBe(5n)
    expect(next(-5n, 'standard')).toBe(-14n)
    expect(next(0n, 'standard')).toBe(0n)
  })

  it('runs 27 to 1 in 111 steps, peaking at 9,232 (OEIS A008884)', () => {
    const run = runToEnd(27n, 'standard')
    expect(run.outcome).toEqual({ kind: 'one', steps: 111 })
    expect(run.path.slice(0, 6)).toEqual([27n, 82n, 41n, 124n, 62n, 31n])
    expect(peak(run.path)).toEqual({ value: 9232n, step: 77 })
    expect(dropsBelow(run.path)).toBe(96)
  })

  it('matches OEIS A006577 and its shortcut version', () => {
    expect(Array.from(stepsUpTo(20, 'standard').slice(1)))
      .toEqual([0, 1, 7, 2, 5, 8, 16, 3, 19, 6, 14, 9, 9, 17, 17, 4, 12, 20, 20, 7])
    const shortcut = stepsUpTo(1000, 'shortcut')
    for (const n of [3, 7, 27, 97, 871]) expect(shortcut[n]).toBe(runToEnd(BigInt(n), 'shortcut').path.length - 1)
  })

  it('finds the record setters of OEIS A006877', () => {
    const steps = stepsUpTo(1000, 'standard')
    const records: number[] = []
    let best = -1
    for (let n = 1; n <= 1000; n++) if (steps[n] > best) { best = steps[n]; records.push(n) }
    expect(records).toEqual([1, 2, 3, 6, 7, 9, 18, 25, 27, 54, 73, 97, 129, 171, 231, 313, 327, 649, 703, 871])
    expect(runToEnd(837799n, 'standard').outcome).toEqual({ kind: 'one', steps: 524 })
  })

  it('finds the loops among the negative numbers', () => {
    expect(cycleFrom(0n, 'standard')).toEqual([0n, 0n])
    expect(cycleFrom(-1n, 'standard')).toEqual([-1n, -2n, -1n])
    expect(cycleFrom(-5n, 'standard')).toEqual([-5n, -14n, -7n, -20n, -10n, -5n])
    expect(cycleFrom(-17n, 'standard')).toEqual([
      -17n, -50n, -25n, -74n, -37n, -110n, -55n, -164n, -82n, -41n, -122n, -61n, -182n, -91n, -272n, -136n, -68n, -34n, -17n,
    ])
    expect(runToEnd(-3n, 'standard').outcome).toEqual({ kind: 'cycle', start: 3, period: 2 })
    expect(runToEnd(-5n, 'standard').outcome).toEqual({ kind: 'cycle', start: 0, period: 5 })
    expect(runToEnd(0n, 'standard').outcome).toEqual({ kind: 'cycle', start: 0, period: 1 })
  })

  it('reads and writes numbers', () => {
    expect(parseStart('1,000')).toBe(1000n)
    expect(parseStart('−17')).toBe(-17n)
    expect(parseStart('abc')).toBeNull()
    expect(formatNumber(-1234567n)).toBe('−1,234,567')
    expect(formatNumber(6n, 'binary')).toBe('110')
  })

  it('handles huge starts', () => {
    const big = 2n ** 300n + 7n
    expect(runToEnd(big, 'standard').outcome.kind).toBe('one')
  })
})

describe('Every start chart', () => {
  it('picks the dot nearest a click in both directions', async () => {
    const { dotCenter, nearestStart } = await import('./startsChart')
    const steps = stepsUpTo(10_000, 'standard')
    const most = Math.max(...steps)
    // The tallest dot, 6,171 (261 steps): a click just above it picks it, though many starts share its column.
    const [x, y] = dotCenter(6171, steps[6171], 10_000, most)
    expect(nearestStart(steps, 10_000, most, x + 1, y - 6)).toBe(6171)
    // Low on the chart in the same column, the nearest dot is a different start.
    expect(nearestStart(steps, 10_000, most, x, 390)).not.toBe(6171)
  })
})
