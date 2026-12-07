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
  it('starts on the 2-state champion, about to use the row for state 1 reading 0', () => {
    render(<TuringMachines />)
    expect(screen.getByRole('button', { name: '2 states' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText('State 1 reading 0: next state')).toHaveValue('2')
    expect(activeRow()).toHaveTextContent('the rule in use')
    expect(within(activeRow()!).getByLabelText('State 1 reading 0: write')).toBeInTheDocument()
  })

  it('steps, counts steps and 1s, and lights up the next row', () => {
    render(<TuringMachines />)
    press('Step')
    expect(screen.getByRole('status')).toHaveTextContent('Step 1: In state 1 reading 0, it wrote 1 and moved right. Now in state 2, reading 0. 1 1 on the tape.')
    expect(within(activeRow()!).getByLabelText('State 2 reading 0: write')).toBeInTheDocument()
    expect(count('Steps')).toBe('1')
    press('Back')
    expect(count('Steps')).toBe('0')
  })

  it('halts the 2-state champion after 6 steps with four 1s', () => {
    render(<TuringMachines />)
    press('Step', 6)
    expect(screen.getByRole('status')).toHaveTextContent('Halted after 6 steps, with 4 1s on the tape.')
    expect(count('1s on the tape')).toBe('4')
    expect(screen.getByRole('button', { name: 'Step' })).toBeDisabled()
    expect(activeRow()).toHaveTextContent('this rule halted the machine')
    expect(screen.getByText('Halted: the last rule went to state 0.')).toBeInTheDocument()
  })

  it('refuses a table with no rule to state 0', () => {
    render(<TuringMachines />)
    fireEvent.change(screen.getByLabelText('State 2 reading 1: next state'), { target: { value: '1' } })
    expect(screen.getByRole('alert')).toHaveTextContent('No rule goes to state 0, so this machine could never halt.')
    expect(screen.getByRole('button', { name: 'Step' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Skip to the end' })).toBeDisabled()
  })

  it('flags rules that point at a removed state', () => {
    render(<TuringMachines />)
    fireEvent.change(screen.getByLabelText('Number of states'), { target: { value: '1' } })
    expect(screen.getByRole('alert')).toHaveTextContent('goes to state 2, but there is only 1 state')
  })

  it('says the Never halts machine runs off into blank tape', () => {
    render(<TuringMachines />)
    press('Never halts')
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
    expect(screen.getByRole('button', { name: '4 states' })).toHaveAttribute('aria-pressed', 'true')
    expect(window.location.search).toBe('?preset=bb4')
    fireEvent.change(screen.getByLabelText('Machine code'), { target: { value: '1RB' } })
    expect(screen.getByText(/needs 6 characters/)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('State 1 reading 0: move'), { target: { value: 'L' } })
    expect(window.location.search).toBe('?machine=1LB1LB_1LA0LC_1RZ1LD_1RD0RA')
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
    expect(screen.getByRole('status')).toHaveTextContent('Start: state 1')
    expect(count('Steps')).toBe('47,176,870')
    expect(count('1s on the tape')).toBe('4,098')
    expect(count('State')).toBe('0 (halted)')
    expect(screen.getByRole('button', { name: 'Skip to the end' })).toBeDisabled()
    // Stepping again goes back to counting the trace.
    press('Step')
    expect(count('Steps')).toBe('1')
  }, 30_000)

  it('shows the tape as black and white squares', () => {
    render(<TuringMachines />)
    fireEvent.click(screen.getByLabelText('Black and white (black is 1)'))
    press('Step')
    expect(document.querySelectorAll('.tm-steps .tm-black').length).toBe(1)
    fireEvent.click(screen.getByLabelText('Picture'))
    expect(screen.getByRole('img', { name: /each 1 on the tape is a black square/ })).toBeInTheDocument()
  })
})
