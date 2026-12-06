import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import Collatz from './Collatz'

afterEach(() => {
  cleanup()
  localStorage.clear()
  window.history.replaceState(null, '', '/')
})

const press = (name: string, times = 1) => {
  for (let i = 0; i < times; i++) fireEvent.click(screen.getByRole('button', { name }))
}

describe('Collatz explorer', () => {
  it('starts on 27 and steps through its path', () => {
    render(<Collatz />)
    expect(screen.getByRole('button', { name: '27' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText('Starting number')).toHaveValue('27')
    press('Step')
    expect(screen.getByRole('status')).toHaveTextContent('Step 1: 82 is even')
    press('Back')
    expect(screen.getByRole('status')).toHaveTextContent('Step 0: 27 is odd, so next comes 3 × 27 + 1.')
  })

  it('skips to the end', () => {
    render(<Collatz />)
    press('Skip to the end')
    expect(screen.getByRole('status')).toHaveTextContent('Reached 1 after 111 steps.')
    expect(screen.getByText(/The highest number is 9,232, at step 77/)).toBeInTheDocument()
  })

  it('finds the loop through −5', () => {
    render(<Collatz />)
    press('−5')
    press('Skip to the end')
    expect(screen.getByText(/From step 0 it goes around a cycle of 5 numbers/)).toBeInTheDocument()
  })

  it('uses the shortcut rule', () => {
    render(<Collatz />)
    fireEvent.click(screen.getByLabelText('(3n + 1) ÷ 2, the shortcut'))
    press('Skip to the end')
    expect(screen.getByRole('status')).toHaveTextContent('Reached 1 after 70 steps.')
  })

  it('reads the start from the address bar', () => {
    window.history.replaceState(null, '', '/?n=-17')
    render(<Collatz />)
    expect(screen.getByRole('button', { name: '−17' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('switches views', () => {
    render(<Collatz />)
    fireEvent.click(screen.getByLabelText('Chart'))
    expect(screen.getByRole('img', { name: /Chart of the 1 number/ })).toBeInTheDocument()
    fireEvent.click(screen.getByLabelText('Every start'))
    expect(screen.getByRole('img', { name: /most is 261 steps, for 6,171/ })).toBeInTheDocument()
  })
})
