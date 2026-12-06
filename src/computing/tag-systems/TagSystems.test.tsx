import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent, within, waitFor } from '@testing-library/react'
import TagSystems from './TagSystems'

afterEach(() => {
  cleanup()
  localStorage.clear()
  window.history.replaceState(null, '', '/')
})

const press = (name: string, times = 1) => {
  for (let i = 0; i < times; i++) fireEvent.click(screen.getByRole('button', { name }))
}

/** Whole steps, so each Step press is one step. */
const wholeSteps = () => fireEvent.click(screen.getByLabelText('Show each step in stages'))

describe('Tag systems explorer', () => {
  it('starts on the Halts example', () => {
    render(<TagSystems />)
    expect(screen.getByRole('button', { name: 'Halts' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText('Erasure number')).toHaveValue(2)
    expect(screen.getByLabelText('Starting word')).toHaveValue('aaab')
    expect(screen.getByLabelText('Symbol 1')).toHaveValue('a')
    expect(screen.getByLabelText('Word appended after a')).toHaveValue('abbb')
  })

  it('shows a step in stages and lights up the rule it uses', () => {
    render(<TagSystems />)
    const table = screen.getByRole('table', { name: /Append, then erase/ })
    press('Step')
    expect(screen.getByRole('status')).toHaveTextContent('the first symbol is a, so its rule says to append abbb')
    expect(within(table).getAllByRole('row').find(r => r.classList.contains('active'))).toHaveTextContent('a→abbb')
    press('Append')
    expect(screen.getByRole('status')).toHaveTextContent('appended abbb. Next, erase the first 2 symbols.')
    press('Erase')
    expect(screen.getByRole('status')).toHaveTextContent('Step 1: the word has 6 symbols.')
    press('Back')
    expect(screen.getByRole('status')).toHaveTextContent('Step 0')
  })

  it('halts when the word has fewer symbols than the erasure number', () => {
    render(<TagSystems />)
    wholeSteps()
    press('Step', 24)
    expect(screen.getByRole('status')).toHaveTextContent('Halted after 24 steps: the word has fewer than 2 symbols.')
    expect(screen.getByRole('button', { name: 'Step' })).toBeDisabled()
  })

  it('stops at the halting symbol', () => {
    render(<TagSystems />)
    wholeSteps()
    press('Halting symbol')
    press('Step', 5)
    expect(screen.getByRole('status')).toHaveTextContent('Halted after 5 steps: the halting symbol H is at the front.')
  })

  it('spots a cycle', () => {
    render(<TagSystems />)
    wholeSteps()
    press('Cycles')
    press('Step', 20)
    expect(screen.getByRole('status')).toHaveTextContent('Step 20 is the same word as step 8')
    expect(screen.getByText(/Cycles: from step 8 on, the same 12 words repeat forever/)).toBeInTheDocument()
  })

  it('runs to the end and reports growth honestly', async () => {
    render(<TagSystems />)
    press('Grows forever')
    press('Skip to the end')
    await waitFor(() => expect(screen.getByText(/Probably grows forever/)).toBeInTheDocument(), { timeout: 10000 })
    expect(screen.getByText(/Running it can't prove that/)).toBeInTheDocument()
  }, 15000)

  it('charts lengths when Play stops on a cycle, without Skip to the end', () => {
    render(<TagSystems />)
    wholeSteps()
    press('Cycles')
    press('Step', 20)
    expect(screen.getByText(/Length of the word over the 20 steps/)).toBeInTheDocument()
    expect(screen.getByText(/steps 8 to 20, is one time around the cycle/)).toBeInTheDocument()
  })

  it('fills in the steps after Skip to the end', async () => {
    render(<TagSystems />)
    press('Skip to the end')
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Halted after 24 steps'))
  })

  it('charts lengths only through the first time around a cycle', async () => {
    render(<TagSystems />)
    press('Cycles')
    press('Skip to the end')
    await waitFor(() => expect(screen.getByText(/Length of the word over the 20 steps/)).toBeInTheDocument())
    expect(screen.getByText(/steps 8 to 20, is one time around the cycle/)).toBeInTheDocument()
  })

  it('steps through the Collatz system and lists the numbers it passes', () => {
    render(<TagSystems />)
    wholeSteps()
    press('Collatz (3N+1)')
    expect(window.location.search).toBe('?preset=collatz&word=aaa')
    press('Step', 24)
    expect(screen.getByRole('status')).toHaveTextContent('Halted after 24 steps')
    expect(screen.getByText(/Collatz numbers so far/).parentElement).toHaveTextContent('3, 5, 8, 4, 2, 1')
  })

  it('accepts a system of your own and puts it in the address', () => {
    render(<TagSystems />)
    wholeSteps()
    fireEvent.change(screen.getByLabelText('Word appended after a'), { target: { value: 'b' } })
    fireEvent.change(screen.getByLabelText('Starting word'), { target: { value: 'aab' } })
    expect(window.location.search).toBe('?m=2&rules=a%3Ab%2Cb%3Ab&word=aab')
    press('Step')
    expect(screen.getByRole('status')).toHaveTextContent('Step 1: the word has 2 symbols.')
  })

  it('explains what is wrong with a system it cannot run', () => {
    render(<TagSystems />)
    fireEvent.change(screen.getByLabelText('Starting word'), { target: { value: 'abc' } })
    expect(screen.getByRole('alert')).toHaveTextContent('This symbol has no rule: c.')
    expect(screen.getByRole('button', { name: 'Step' })).toBeDisabled()
  })
})

describe('Tag systems accessibility', () => {
  it('reads each step of the list in words', () => {
    render(<TagSystems />)
    const list = screen.getByRole('list', { name: 'Steps' })
    expect(list).toHaveAttribute('tabindex', '0')
    expect(within(list).getByText(/^Start: /)).toBeInTheDocument()
    press('Step')
    expect(within(list).getByText(/^Step 1, in progress: the first symbol is a, so append a b b b\.$/)).toBeInTheDocument()
    press('Append')
    press('Erase')
    expect(within(list).getByText(/^Step 1: first symbol a, append a b b b, erase 2, giving /)).toBeInTheDocument()
  })

  it('stops announcing every step while playing', () => {
    render(<TagSystems />)
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite')
    press('Play')
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'off')
    press('Pause')
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite')
  })
})
