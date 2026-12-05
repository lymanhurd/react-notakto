import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import TagSystems from './TagSystems'

afterEach(() => {
  cleanup()
  window.history.replaceState(null, '', '/')
})

describe('Tag systems explorer', () => {
  it("starts on Post's system", () => {
    render(<TagSystems />)
    expect(screen.getByRole('button', { name: "Post's tag system" })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText('Deletion number')).toHaveValue(3)
    expect(screen.getByLabelText('Word')).toHaveValue('100100100000')
  })

  it('steps through the Collatz system and lists the numbers it passes', () => {
    render(<TagSystems />)
    fireEvent.click(screen.getByRole('button', { name: 'Collatz (3N+1)' }))
    expect(window.location.search).toBe('?preset=collatz&word=aaa')
    const stepButton = screen.getByRole('button', { name: 'Step' })
    for (let i = 0; i < 30; i++) if (!stepButton.hasAttribute('disabled')) fireEvent.click(stepButton)
    expect(screen.getByRole('status')).toHaveTextContent('Halted after 24 steps')
    expect(screen.getByText(/Collatz numbers so far/).parentElement).toHaveTextContent('3, 5, 8, 4, 2, 1')
  })

  it('spots a cycle', () => {
    window.history.replaceState(null, '', '/?preset=post&word=100000')
    render(<TagSystems />)
    const stepButton = screen.getByRole('button', { name: 'Step' })
    for (let i = 0; i < 30; i++) if (!stepButton.hasAttribute('disabled')) fireEvent.click(stepButton)
    expect(screen.getByRole('status')).toHaveTextContent('Step 23 repeats the word from step 17')
  })

  it('accepts a system of your own and puts it in the address', () => {
    render(<TagSystems />)
    fireEvent.change(screen.getByLabelText('Deletion number'), { target: { value: '2' } })
    fireEvent.change(screen.getByLabelText('Rules, one per line'), { target: { value: 'x -> y\ny -> ' } })
    fireEvent.change(screen.getByLabelText('Word'), { target: { value: 'xxy' } })
    expect(window.location.search).toBe('?m=2&rules=x%3Ay%2Cy%3A&word=xxy')
    fireEvent.click(screen.getByRole('button', { name: 'Step' }))
    expect(screen.getByRole('status')).toHaveTextContent('Step 1: the word has 2 symbols.')
  })

  it('explains what is wrong with a system it cannot run', () => {
    render(<TagSystems />)
    fireEvent.change(screen.getByLabelText('Word'), { target: { value: '102' } })
    expect(screen.getByRole('alert')).toHaveTextContent('This symbol has no rule: 2.')
    expect(screen.getByRole('button', { name: 'Step' })).toBeDisabled()
  })
})
