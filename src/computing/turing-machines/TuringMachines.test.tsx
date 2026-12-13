import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent, within, waitFor } from '@testing-library/react'
import TuringMachines from './TuringMachines'

afterEach(() => {
  cleanup()
  localStorage.clear()
  window.history.replaceState(null, '', '/')
})

const press = (name: string, times = 1) => {
  for (let i = 0; i < times; i++) fireEvent.click(screen.getByRole('button', { name }))
}
const activeRow = () => within(screen.getByRole('table', { name: 'Rules' })).getAllByRole('row').find(r => r.classList.contains('active'))
const count = (name: string) => screen.getByText(name, { selector: 'dt' }).nextElementSibling?.textContent

describe('Turing machines explorer', () => {
  it('starts on the 2-state champion, about to use the row for state A reading 0', () => {
    render(<TuringMachines />)
    expect(screen.getByRole('button', { name: '2 state BB' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText('State A reading 0: next state')).toHaveDisplayValue('B')
    expect(screen.getByLabelText('State B reading 1: next state')).toHaveDisplayValue('Z')
    expect(screen.getByLabelText('State B reading 1: next state')).toHaveClass('tm-halt')
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull()
    expect(activeRow()).toHaveTextContent('the rule in use')
    expect(within(activeRow()!).getByRole('button', { name: 'State A reading 0: write 1' })).toBeInTheDocument()
  })

  it('switches Write and Move with a click', () => {
    render(<TuringMachines />)
    press('State A reading 0: write 1')
    press('State A reading 0: move right')
    expect(screen.getByRole('button', { name: 'State A reading 0: write 0' })).toHaveTextContent('0')
    expect(screen.getByRole('button', { name: 'State A reading 0: move left' })).toHaveTextContent('L')
    expect(window.location.search).toBe('?machine=0LB1LB_1LA1RZ')
  })

  it('writes the state in the head\'s square', () => {
    render(<TuringMachines />)
    press('Step')
    const heads = document.querySelectorAll('.tm-steps .tm-head')
    expect([...heads].map(h => h.textContent)).toEqual(['A', 'B'])
    expect(heads[1]).toHaveClass('tm-white')
  })

  it('steps, counts steps and 1s, and lights up the next row', () => {
    render(<TuringMachines />)
    press('Step')
    expect(screen.getByRole('status')).toHaveTextContent('Step 1: In state A reading 0, it wrote 1 and moved right. Now in state B, reading 0. 1 1 on the tape.')
    expect(within(activeRow()!).getByRole('button', { name: 'State B reading 0: write 1' })).toBeInTheDocument()
    expect(count('Steps')).toBe('1')
    press('Reset')
    expect(count('Steps')).toBe('0')
  })

  it('halts the 2-state champion after 6 steps with four 1s', () => {
    render(<TuringMachines />)
    press('Step', 6)
    expect(screen.getByRole('status')).toHaveTextContent('Halted after 6 steps, with 4 1s on the tape.')
    expect(count('1s on the tape')).toBe('4')
    expect(screen.getByRole('button', { name: 'Step' })).toBeDisabled()
    expect(activeRow()).toHaveTextContent('this rule halted the machine')
    expect(screen.getByText('Halted: the last rule went to Z.')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /Chart of the 1s on the tape over 6 steps: the most was 4, first reached at step 5, and it halted with 4/ })).toBeInTheDocument()
  })

  it('refuses a table with no rule to Z', () => {
    render(<TuringMachines />)
    fireEvent.change(screen.getByLabelText('State B reading 1: next state'), { target: { value: '1' } })
    expect(screen.getByRole('alert')).toHaveTextContent('No rule goes to Z (halt), so this machine could never halt.')
    expect(screen.getByRole('button', { name: 'Step' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Skip to the end' })).toBeDisabled()
  })

  it('flags rules that point at a removed state', () => {
    render(<TuringMachines />)
    fireEvent.change(screen.getByLabelText('States'), { target: { value: '1' } })
    expect(screen.getByRole('alert')).toHaveTextContent('goes to state B, but there is only state A')
  })

  it('says the Never halts machine runs off into blank tape', () => {
    render(<TuringMachines />)
    press('1 state (never halts)')
    press('Step')
    expect(screen.getByRole('status')).toHaveTextContent('moving right into blank tape')
    expect(screen.getByText('Never halts.')).toBeInTheDocument()
  })

  it('spots a repeat', () => {
    window.history.replaceState(null, '', '/?machine=1RB1RB_0LA1RZ')
    render(<TuringMachines />)
    press('Step', 4)
    expect(screen.getByRole('status')).toHaveTextContent('repeats step 1')
  })

  it('reads a machine code and keeps the table and the address bar in step', () => {
    render(<TuringMachines />)
    fireEvent.change(screen.getByLabelText('Machine code'), { target: { value: '1RB1LB_1LA0LC_1RZ1LD_1RD0RA' } })
    expect(screen.getByRole('button', { name: '4 state BB' })).toHaveAttribute('aria-pressed', 'true')
    expect(window.location.search).toBe('?preset=bb4')
    // A code with a mistake, or one the table couldn't run, leaves the table alone.
    for (const [code, error] of [['1RB', /needs 6 characters/], ['1RB1LB', /only state A/], ['1RB1LB_1LA1RB', /No rule goes to Z/]] as const) {
      fireEvent.change(screen.getByLabelText('Machine code'), { target: { value: code } })
      expect(screen.getByText(error)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: '4 state BB' })).toHaveAttribute('aria-pressed', 'true')
      expect(screen.queryByRole('alert')).toBeNull()
    }
    press('State A reading 0: move right')
    expect(window.location.search).toBe('?machine=1LB1LB_1LA0LC_1RZ1LD_1RD0RA')
    expect(screen.getByLabelText('Machine code')).toHaveValue('1LB1LB_1LA0LC_1RZ1LD_1RD0RA')
  })

  it('skips to the end of the 4-state champion and fills in the steps', async () => {
    window.history.replaceState(null, '', '/?preset=bb4')
    render(<TuringMachines />)
    press('Skip to the end')
    await waitFor(() => expect(screen.getByText(/Halts after 107 steps, leaving 13 1s on the tape. That is BB\(4\)/)).toBeInTheDocument())
    expect(count('Steps')).toBe('107')
  })

  it('stops step by step but finishes the 5-state champion with Skip to the end', async () => {
    window.history.replaceState(null, '', '/?preset=bb5')
    render(<TuringMachines />)
    press('Skip to the end')
    await waitFor(() => expect(screen.getByText(/Halts after 47,176,870 steps, leaving 4,098 1s/)).toBeInTheDocument(), { timeout: 20_000 })
    // Step by step stays at the start; the counts show where Skip to the end got to.
    expect(screen.getByRole('status')).toHaveTextContent('Start: state A')
    expect(count('Steps')).toBe('47,176,870')
    expect(count('1s on the tape')).toBe('4,098')
    expect(count('State')).toBe('Z (halted)')
    expect(screen.getByRole('img', { name: /Chart of the 1s on the tape over 47,176,870 steps: the most among points taken every [\d,]+ steps was 12,285, at step [\d,]+, and it halted with 4,098/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Skip to the end' })).toBeDisabled()
    // Stepping again goes back to counting the trace.
    press('Step')
    expect(count('Steps')).toBe('1')
  }, 30_000)

  it('shows the tape as black and white squares, with step numbers that can be hidden', () => {
    render(<TuringMachines />)
    press('Step')
    expect(document.querySelectorAll('.tm-steps .tm-black').length).toBe(1)
    expect(document.querySelectorAll('.tm-steps .tag-step-number').length).toBe(2)
    fireEvent.click(screen.getByLabelText('Show step numbers'))
    expect(document.querySelectorAll('.tm-steps .tag-step-number').length).toBe(0)
    expect(screen.getByRole('list', { name: 'Tape at each step' })).toHaveClass('tm-no-numbers')
    expect(screen.queryByRole('button', { name: /Display settings|Machine details/ })).toBeNull()
  })

  it("keeps Skelet's 43 machines behind the More button", () => {
    render(<TuringMachines />)
    const more = screen.getByRole('button', { name: /More: hard to prove/ })
    expect(more).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('group', { name: "Skelet's 43 machines" })).toBeNull()
    fireEvent.click(more)
    expect(more).toHaveAttribute('aria-expanded', 'true')
    const grid = screen.getByRole('group', { name: "Skelet's 43 machines" })
    expect(within(grid).getAllByRole('button')).toHaveLength(43)
    press('Skelet #17')
    expect(screen.getByRole('button', { name: 'Skelet #17' })).toHaveAttribute('aria-pressed', 'true')
    expect(window.location.search).toBe('?preset=skelet17')
    expect(screen.getByText('Never halts, hard to prove')).toBeInTheDocument()
    expect(screen.getByText(/Chris Xu's 2024 paper/)).toBeInTheDocument()
    fireEvent.click(more)
    expect(screen.queryByRole('group', { name: "Skelet's 43 machines" })).toBeNull()
  })

  it('opens the More list when the address names one of Skelet\'s machines', async () => {
    window.history.replaceState(null, '', '/?preset=skelet33')
    render(<TuringMachines />)
    expect(screen.getByRole('button', { name: 'Skelet #33' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText('Machine code')).toHaveValue('1LC1RD_1RE1RZ_0LD0LC_1RB0RA_1RA1LE')
    press('Skip to the end')
    await waitFor(() => expect(screen.getByText(/Never halts: it has run 47,176,871 steps, past BB\(5\)/)).toBeInTheDocument(), { timeout: 20_000 })
  }, 30_000)

  it('explains the machine code beside the examples', () => {
    render(<TuringMachines />)
    expect(screen.getByText('How to read the machine code')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Machine code'), { target: { value: '1RB' } })
    expect(screen.getByText(/The table is unchanged/)).toBeInTheDocument()
  })
})
