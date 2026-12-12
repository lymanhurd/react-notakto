import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import RestrictionDemo from './RestrictionDemo'
import { FOLDS, allowed, gap, points, verdict } from './restriction'

afterEach(cleanup)

describe('the crystallographic restriction', () => {
  it('allows exactly the 2-, 3-, 4- and 6-fold turns', () => {
    expect(FOLDS.filter(n => allowed(360 / n))).toEqual([2, 3, 4, 6])
  })

  it('finds every whole-degree angle a lattice allows', () => {
    const ok = Array.from({ length: 181 }, (_, d) => d).filter(allowed)
    expect(ok).toEqual([0, 60, 90, 120, 180])
  })

  it('puts A′ and D′ at the same height, 1 + 2 cos θ apart', () => {
    for (const d of [30, 72, 90, 135]) {
      const p = points(d)
      expect(p.A2.y).toBeCloseTo(p.D2.y)
      expect(p.D2.x - p.A2.x).toBeCloseTo(gap(d))
      expect(Math.hypot(p.A2.x - 1, p.A2.y)).toBeCloseTo(1)
    }
  })

  it('says why in words', () => {
    expect(verdict(72)).toContain('not a whole number of steps, so no lattice has this turn')
    expect(verdict(120)).toContain('A′ and D′ land on the same point')
    expect(verdict(60)).toContain('a 6-fold turn')
  })
})

describe('the demo', () => {
  it('checks a turn from a button and from the slider', async () => {
    const user = userEvent.setup()
    render(<RestrictionDemo />)
    await user.click(screen.getByRole('button', { name: /^5-fold/ }))
    expect(await screen.findByText(/no lattice has this turn/, {}, { timeout: 3000 })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Angle of turn'), { target: { value: '90' } })
    expect(screen.getByRole('status')).toHaveTextContent('Turning by 90° (a 4-fold turn): A′D′ = 1 + 2 cos 90° = 1 step, a whole number')
  })
})
