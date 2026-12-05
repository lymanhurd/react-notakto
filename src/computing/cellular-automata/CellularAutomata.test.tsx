import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent, within } from '@testing-library/react'
import CellularAutomata from './CellularAutomata'

afterEach(() => {
  cleanup()
  window.history.replaceState(null, '', '/')
  window.localStorage.clear()
})

describe('Cellular automata explorer', () => {
  it('starts on rule 30 from a single cell', () => {
    render(<CellularAutomata />)
    expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(/^Rule 30 starting from a single cell/)
    expect(screen.getByLabelText('Rule number')).toHaveValue(30)
  })

  it('reads the rule, start and seed from the address bar', () => {
    window.history.replaceState(null, '', '/?rule=110&start=random&seed=42&cells=101')
    render(<CellularAutomata />)
    expect(screen.getByRole('img').getAttribute('aria-label'))
      .toBe('Rule 110 starting from a random row (seed 42), 101 cells across and 51 steps down.')
  })

  it('flips one bit of the rule and updates the address', () => {
    render(<CellularAutomata />)
    fireEvent.click(screen.getByRole('button', { name: '0 0 0 becomes 0' }))
    expect(screen.getByLabelText('Rule number')).toHaveValue(31)
    expect(window.location.search).toBe('?rule=31')
  })

  it('keeps the related rules anchored to the chosen rule', () => {
    render(<CellularAutomata />)
    const mirror = screen.getByRole('button', { name: /^Mirror 86/ })
    fireEvent.click(mirror)
    fireEvent.click(mirror)
    expect(screen.getByLabelText('Rule number')).toHaveValue(86)
    expect(mirror).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /^Original 30/ })).toHaveAttribute('aria-pressed', 'false')
    expect(window.location.search).toBe('?rule=30&view=mirror')
    fireEvent.click(screen.getByRole('button', { name: /^Original 30/ }))
    expect(screen.getByLabelText('Rule number')).toHaveValue(30)
  })

  it('steps through the different related rules and back', () => {
    render(<CellularAutomata />)
    const next = screen.getByRole('button', { name: 'Next related rule' })
    const seen = [86, 135, 149, 30].map(() => {
      fireEvent.click(next)
      return Number((screen.getByLabelText('Rule number') as HTMLInputElement).value)
    })
    expect(seen).toEqual([86, 135, 149, 30])
  })

  it('skips repeated relatives', () => {
    window.history.replaceState(null, '', '/?rule=90')
    render(<CellularAutomata />)
    const next = screen.getByRole('button', { name: 'Next related rule' })
    fireEvent.click(next)
    expect(screen.getByLabelText('Rule number')).toHaveValue(165)
    fireEvent.click(next)
    expect(screen.getByLabelText('Rule number')).toHaveValue(90)
  })

  it('makes an edited rule the new anchor', () => {
    window.history.replaceState(null, '', '/?rule=30&view=mirror')
    render(<CellularAutomata />)
    fireEvent.click(screen.getByRole('button', { name: '0 0 0 becomes 0' }))
    expect(screen.getByLabelText('Rule number')).toHaveValue(87)
    expect(screen.getByRole('button', { name: /^Original 87/ })).toHaveAttribute('aria-pressed', 'true')
  })

  it('shows a seed when the start is random', () => {
    render(<CellularAutomata />)
    expect(screen.queryByLabelText('Seed')).toBeNull()
    fireEvent.click(screen.getByLabelText('Random cells'))
    expect(screen.getByLabelText('Seed')).toBeInTheDocument()
  })
})

describe('Cellular automata explorer additions', () => {
  it('shows the cells per row above the picture', () => {
    render(<CellularAutomata />)
    const select = screen.getByLabelText('Cells per row')
    expect(select).toHaveValue('201')
    expect(screen.getByText('101 steps')).toBeInTheDocument()
  })

  it('marks bits the picture never uses', () => {
    window.history.replaceState(null, '', '/?rule=4')
    render(<CellularAutomata />)
    expect(screen.getByRole('button', { name: '1 1 1 becomes 0, unused in this picture' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '0 1 0 becomes 1' })).toBeInTheDocument()
    expect(screen.getByText(/uses 4 of the 8 bits/)).toBeInTheDocument()
  })

  it('lights the categories that apply and explains them in a popup', () => {
    window.history.replaceState(null, '', '/?rule=90')
    render(<CellularAutomata />)
    expect(screen.getByRole('button', { name: 'Linear, applies' })).toHaveClass('lit')
    expect(screen.getByRole('button', { name: 'Class III, applies' })).toHaveClass('lit')
    expect(screen.getByRole('button', { name: 'Bijective, does not apply' })).not.toHaveClass('lit')
    fireEvent.click(screen.getByRole('button', { name: 'Linear, applies' }))
    expect(screen.getByRole('heading', { name: 'Linear' })).toBeInTheDocument()
    expect(screen.getByText('Rule 90 is linear: new cell = left XOR right.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Rule 150' }))
    expect(screen.getByLabelText('Rule number')).toHaveValue(150)
    expect(screen.queryByRole('heading', { name: 'Linear' })).toBeNull()
  })

  it('offers even and odd colors only for neighbors-only rules', () => {
    render(<CellularAutomata />)
    expect(screen.queryByLabelText('Color the two halves')).toBeNull()
    cleanup()
    window.history.replaceState(null, '', '/?rule=90&start=random&seed=5')
    render(<CellularAutomata />)
    fireEvent.click(screen.getByLabelText('Color the two halves'))
    // An even ring keeps the halves apart.
    expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(/202 cells across/)
    fireEvent.click(screen.getByRole('button', { name: 'Re-randomize orange starting cells' }))
    expect(window.location.search).toMatch(/parity=on&odd=\d+/)
    expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(/orange cells re-randomized/)
    fireEvent.click(screen.getByRole('button', { name: 'Restore starting row' }))
    expect(window.location.search).toBe('?rule=90&start=random&seed=5&parity=on')
  })

  it('flips a cell by column and step, and clears it again', () => {
    render(<CellularAutomata />)
    fireEvent.change(screen.getByLabelText('Column'), { target: { value: '10' } })
    fireEvent.change(screen.getByLabelText('Step'), { target: { value: '5' } })
    fireEvent.click(screen.getByRole('button', { name: 'Flip cell' }))
    expect(window.location.search).toBe('?rule=30&flip=5.10')
    expect(screen.getByText(/^1 cell flipped, \d+ cells differ in all\.$/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Clear flipped cells' }))
    expect(window.location.search).toBe('?rule=30')
    expect(screen.getByText('No cells flipped.')).toBeInTheDocument()
  })

  it('reads flipped cells from the address bar', () => {
    window.history.replaceState(null, '', '/?rule=90&flip=0.3,2.7')
    render(<CellularAutomata />)
    expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(/2 cells were flipped by hand/)
  })
})

describe('Cellular automata explorer layout', () => {
  it('separates rule settings from display settings', () => {
    render(<CellularAutomata />)
    const rule = screen.getByRole('region', { name: /^Rule/ })
    const display = screen.getByRole('region', { name: /^Display/ })
    expect(within(rule).getByLabelText('Rule number')).toBeInTheDocument()
    expect(within(rule).getByRole('button', { name: 'Next related rule' })).toBeInTheDocument()
    expect(within(display).getByLabelText('Cells per row')).toBeInTheDocument()
    expect(within(display).getByLabelText('Random cells')).toBeInTheDocument()
    expect(within(display).getByRole('button', { name: 'Flip cell' })).toBeInTheDocument()
  })

  it('folds a panel down to a summary and remembers it', () => {
    render(<CellularAutomata />)
    const toggle = screen.getByRole('button', { name: /^Display/ })
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(toggle).toHaveTextContent('201 cells · single cell')
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByLabelText('Cells per row')).not.toBeVisible()
    cleanup()
    render(<CellularAutomata />)
    expect(screen.getByRole('button', { name: /^Display/ })).toHaveAttribute('aria-expanded', 'false')
  })

  it('keeps flip cells folded until there are flips to see', () => {
    render(<CellularAutomata />)
    const flips = () => screen.getByText('Flip cells').closest('details')
    expect(flips()).not.toHaveAttribute('open')
    cleanup()
    window.history.replaceState(null, '', '/?rule=90&flip=0.3')
    render(<CellularAutomata />)
    expect(flips()).toHaveAttribute('open')
  })
})
