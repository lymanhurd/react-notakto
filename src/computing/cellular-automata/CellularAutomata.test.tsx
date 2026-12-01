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

  it('steps through the related rules', () => {
    render(<CellularAutomata />)
    fireEvent.click(screen.getByRole('button', { name: 'Next related rule' }))
    expect(screen.getByLabelText('Rule number')).toHaveValue(86)
  })

  it('shows a seed when the start is random', () => {
    render(<CellularAutomata />)
    expect(screen.queryByLabelText('Seed')).toBeNull()
    fireEvent.click(screen.getByLabelText('Random cells'))
    expect(screen.getByLabelText('Seed')).toBeInTheDocument()
  })
})
