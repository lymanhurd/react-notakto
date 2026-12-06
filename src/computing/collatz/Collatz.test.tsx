import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent, within } from '@testing-library/react'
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
    expect(screen.getByLabelText('Your number')).toHaveValue('27')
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
    fireEvent.click(screen.getByLabelText('(3n + 1)/2, the shortcut'))
    press('Skip to the end')
    expect(screen.getByRole('status')).toHaveTextContent('Reached 1 after 70 steps.')
  })

  it('reads the start from the address bar', () => {
    window.history.replaceState(null, '', '/?n=-17')
    render(<Collatz />)
    expect(screen.getByLabelText('Your number')).toHaveValue('−17')
  })

  it('takes your own number up to a million', () => {
    render(<Collatz />)
    const input = screen.getByLabelText('Your number')
    fireEvent.change(input, { target: { value: '1000001' } })
    expect(screen.getByRole('alert')).toHaveTextContent('between −1,000,000 and 1,000,000')
    expect(screen.getByRole('status')).toHaveTextContent('Step 0: 27')
    fireEvent.change(input, { target: { value: '-3' } })
    expect(screen.getByRole('status')).toHaveTextContent('Step 0: −3')
  })

  it('switches views', () => {
    render(<Collatz />)
    fireEvent.click(screen.getByLabelText('Chart'))
    expect(screen.getByRole('img', { name: /Chart of the 1 number/ })).toBeInTheDocument()
    press('Every start')
    expect(screen.getByRole('application', { name: /most is 261 steps, for 6,171/ })).toBeInTheDocument()
  })

  it('selects a start on the Every start chart and runs it only from the Run button', () => {
    render(<Collatz />)
    press('Every start')
    // The current start is selected to begin with.
    expect(screen.getByRole('button', { name: 'Run 27' })).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('application'), { key: 'End' })
    // Selecting doesn't run anything yet: the chart is still showing.
    expect(screen.getByRole('application')).toBeInTheDocument()
    press('Run 10,000')
    expect(window.location.search).toBe('?n=10000')
    expect(screen.getByRole('list', { name: 'Path' })).toBeInTheDocument()
  })
})

describe('Collatz accessibility', () => {
  it('says the step and parity of each number in the path', () => {
    render(<Collatz />)
    const path = screen.getByRole('list', { name: 'Path' })
    expect(path).toHaveAttribute('tabindex', '0')
    expect(within(path).getAllByRole('listitem')[0]).toHaveTextContent(/^Step 0: 27, odd\./)
  })

  it('runs a start chosen with the keyboard on the Every start chart', () => {
    render(<Collatz />)
    fireEvent.click(screen.getByRole('button', { name: 'Every start' }))
    const chart = screen.getByRole('application')
    chart.focus()
    fireEvent.keyDown(chart, { key: 'ArrowRight' })
    expect(screen.getByText('28 selected: 18 steps. Press Enter to run it.')).toBeInTheDocument()
    fireEvent.keyDown(chart, { key: 'Enter' })
    expect(window.location.search).toBe('?n=28')
    expect(screen.getByRole('list', { name: 'Path' })).toBeInTheDocument()
  })
})
