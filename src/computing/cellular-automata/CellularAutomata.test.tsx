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
    expect(screen.getByRole('application').getAttribute('aria-label')).toMatch(/^Rule 30 starting from a single cell/)
    expect(screen.getByLabelText('Rule number')).toHaveValue(30)
  })

  it('reads the rule, start and seed from the address bar', () => {
    window.history.replaceState(null, '', '/?rule=110&start=random&seed=42&cells=101')
    render(<CellularAutomata />)
    expect(screen.getByRole('application').getAttribute('aria-label'))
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

  it('marks relatives that repeat a rule', () => {
    window.history.replaceState(null, '', '/?rule=90')
    render(<CellularAutomata />)
    expect(screen.getByRole('button', { name: /^Mirror 90 ?\(same\)/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Next related rule' })).toBeNull()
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
  it('shows the width above the picture', () => {
    render(<CellularAutomata />)
    const select = screen.getByLabelText('Width')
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
    for (const r of [0, 60, 90, 102, 150, 170, 204, 240]) expect(screen.getByRole('button', { name: `Rule ${r}` })).toBeInTheDocument()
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
    expect(screen.getByRole('application').getAttribute('aria-label')).toMatch(/202 cells across/)
    fireEvent.click(screen.getByRole('button', { name: 'Re-randomize orange starting cells' }))
    expect(window.location.search).toMatch(/parity=on&odd=\d+/)
    expect(screen.getByRole('application').getAttribute('aria-label')).toMatch(/orange cells re-randomized/)
    fireEvent.click(screen.getByRole('button', { name: 'Restore starting row' }))
    expect(window.location.search).toBe('?rule=90&start=random&seed=5&parity=on')
  })

  it('flips a clicked cell, and clears it again', () => {
    render(<CellularAutomata />)
    const canvas = screen.getByRole('application')
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 201, height: 101 }) as DOMRect
    fireEvent.click(canvas, { clientX: 10.5, clientY: 5.5 })
    expect(screen.queryByRole('button', { name: 'Flip cell' })).toBeNull()
    expect(window.location.search).toBe('?rule=30&flip=5.10')
    expect(screen.getByText(/^1 cell flipped, \d+ cells differ in all\.$/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Clear flipped cells' }))
    expect(window.location.search).toBe('?rule=30')
    expect(screen.getByText('No cells flipped.')).toBeInTheDocument()
  })

  it('reads flipped cells from the address bar', () => {
    window.history.replaceState(null, '', '/?rule=90&flip=0.3,2.7')
    render(<CellularAutomata />)
    expect(screen.getByRole('application').getAttribute('aria-label')).toMatch(/2 cells were flipped by hand/)
  })
})

describe('Cellular automata explorer layout', () => {
  it('says the page is about elementary automata', () => {
    render(<CellularAutomata />)
    expect(screen.getByText('elementary cellular automata')).toBeInTheDocument()
  })

  it('puts display settings right above the picture and rule settings below', () => {
    render(<CellularAutomata />)
    const display = screen.getByRole('region', { name: 'Display settings' })
    const rule = screen.getByRole('region', { name: 'Rule settings' })
    expect(display.nextElementSibling).toBe(screen.getByRole('application').parentElement)
    expect(within(display).getByLabelText('Width')).toBeInTheDocument()
    expect(within(display).getByLabelText('Random cells')).toBeInTheDocument()
    expect(within(display).getByRole('button', { name: 'Clear flipped cells' })).toBeInTheDocument()
    expect(within(rule).getByLabelText('Rule number')).toBeInTheDocument()
    expect(within(rule).getByRole('button', { name: /^Mirror 86/ })).toBeInTheDocument()
  })

  it('folds the rule details but keeps the rule number in view, and remembers it', () => {
    render(<CellularAutomata />)
    const toggle = screen.getByRole('button', { name: 'Rule details' })
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByLabelText('Rule number')).toBeVisible()
    expect(screen.queryByRole('button', { name: /^Mirror 86/ })).toBeNull()
    cleanup()
    render(<CellularAutomata />)
    expect(screen.getByRole('button', { name: 'Rule details' })).toHaveAttribute('aria-expanded', 'false')
  })

  it('folds the display settings to a summary', () => {
    render(<CellularAutomata />)
    const toggle = screen.getByRole('button', { name: /^Display settings/ })
    fireEvent.click(toggle)
    expect(toggle).toHaveTextContent('201 cells · single cell')
    expect(screen.getByLabelText('Width')).not.toBeVisible()
  })

  it('drops the repeated class descriptions at the bottom', () => {
    render(<CellularAutomata />)
    expect(screen.queryByRole('heading', { name: 'Kinds of rules' })).toBeNull()
  })
})

describe('Cellular automata references', () => {
  it('links the class note to its sources', () => {
    window.history.replaceState(null, '', '/?rule=110')
    render(<CellularAutomata />)
    fireEvent.click(screen.getByRole('button', { name: 'Class IV, applies' }))
    expect(screen.getByRole('link', { name: "Genaro Martínez's 2013 table" })).toHaveAttribute('href', 'https://arxiv.org/abs/1306.5577')
    expect(screen.getByRole('link', { name: 'Li and Packard (1990)' })).toHaveAttribute('href', expect.stringContaining('04-3-3.pdf'))
  })

  it('names a Garden of Eden block and a colliding pair in the popups', () => {
    window.history.replaceState(null, '', '/?rule=110')
    render(<CellularAutomata />)
    fireEvent.click(screen.getByRole('button', { name: 'Surjective, does not apply' }))
    expect(screen.getByText(/the block 01010 can only ever appear in the starting row/)).toBeInTheDocument()
  })

  it('links A New Kind of Science early and lists the references', () => {
    render(<CellularAutomata />)
    expect(screen.getByRole('link', { name: /A New Kind of Science/ })).toHaveAttribute('href', 'https://www.wolframscience.com/nks/p53/')
    expect(screen.getByRole('heading', { name: 'References' })).toBeInTheDocument()
  })
})

describe('Cellular automata keyboard', () => {
  it('moves a cursor over the picture with the arrow keys and flips with Enter', () => {
    render(<CellularAutomata />)
    const canvas = screen.getByRole('application')
    expect(canvas).toHaveAttribute('tabindex', '0')
    canvas.focus()
    fireEvent.keyDown(canvas, { key: 'ArrowDown' })
    expect(screen.getByText(/^Step 1, cell 101 of 201: on\./)).toBeInTheDocument()
    fireEvent.keyDown(canvas, { key: 'ArrowRight', shiftKey: true })
    expect(screen.getByText(/^Step 1, cell 111 of 201: off\./)).toBeInTheDocument()
    fireEvent.keyDown(canvas, { key: 'Enter' })
    expect(window.location.search).toBe('?rule=30&flip=1.110')
    expect(screen.getByText('Turned on step 1, cell 111.')).toBeInTheDocument()
    fireEvent.keyDown(canvas, { key: 'd' })
    expect(screen.getByText(/^Rule 30 starting from a single cell.*1 cell was flipped by hand.*Step 1, cell 111 of 201: on, flipped by hand\./)).toBeInTheDocument()
  })

  it('returns focus to the property button when its popup closes', () => {
    render(<CellularAutomata />)
    const opener = screen.getAllByRole('button', { name: /applies/ })[0]
    opener.focus()
    fireEvent.click(opener)
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(document.activeElement).toBe(opener)
  })
})
