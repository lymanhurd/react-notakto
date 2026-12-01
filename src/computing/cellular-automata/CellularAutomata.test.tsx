import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import CellularAutomata from './CellularAutomata'

afterEach(() => {
  cleanup()
  window.history.replaceState(null, '', '/')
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
