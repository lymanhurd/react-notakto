import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent, act } from '@testing-library/react'
import AccessibilityOptions from './AccessibilityOptions'
import { saveA11y, DEFAULT_A11Y, loadA11y } from './a11yPrefs'
import KaylesGame from '../kayles/KaylesGame'
import NimGame from '../nim/NimGame'

beforeEach(() => {
  localStorage.clear()
  document.documentElement.className = ''
  window.history.pushState({}, '', '/')
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('accommodation settings', () => {
  it('opens from the Accessibility button and saves each choice', () => {
    render(<AccessibilityOptions />)
    const button = screen.getByRole('button', { name: 'Accessibility' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    fireEvent.click(screen.getByRole('checkbox', { name: /Larger pieces/ }))
    fireEvent.click(screen.getByRole('checkbox', { name: /High contrast/ }))
    fireEvent.click(screen.getByRole('radio', { name: /Wait for me/ }))
    expect(loadA11y()).toEqual({ ...DEFAULT_A11Y, large: true, contrast: true, speed: 'wait' })
    expect(document.documentElement).toHaveClass('a11y-large', 'a11y-contrast')
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
  })

  it('"Wait for me": the computer moves only when told to', () => {
    vi.useFakeTimers()
    saveA11y({ ...DEFAULT_A11Y, speed: 'wait' })
    render(<KaylesGame />)
    const pins = () => document.querySelectorAll('.pin:not(.down)').length
    const before = pins()
    fireEvent.click(screen.getByRole('button', { name: 'Knock down pin 1' }))
    act(() => {
      vi.advanceTimersByTime(10000)
    })
    expect(pins()).toBe(before - 1)
    fireEvent.keyDown(window, { key: 'c' })
    expect(pins()).toBeLessThan(before - 1)
    expect(screen.queryByRole('button', { name: /Let the computer move/ })).toBeNull()
  })

  it('"Wait for me" works in Nim too, with the button', () => {
    vi.useFakeTimers()
    saveA11y({ ...DEFAULT_A11Y, speed: 'wait' })
    render(<NimGame />)
    fireEvent.click(screen.getByRole('button', { name: 'Row 3: take 1 stone' }))
    fireEvent.click(screen.getByRole('button', { name: 'Take 1' }))
    act(() => {
      vi.advanceTimersByTime(10000)
    })
    expect(screen.getByRole('status').textContent).toMatch(/^The computer is taking/)
    fireEvent.click(screen.getByRole('button', { name: /Let the computer move/ }))
    expect(screen.getByRole('status').textContent).toMatch(/^The computer took/)
  })

  it('"Slow" waits about three seconds', () => {
    vi.useFakeTimers()
    saveA11y({ ...DEFAULT_A11Y, speed: 'slow' })
    render(<NimGame />)
    fireEvent.click(screen.getByRole('button', { name: 'Row 3: take 1 stone' }))
    fireEvent.click(screen.getByRole('button', { name: 'Take 1' }))
    act(() => {
      vi.advanceTimersByTime(2000)
    })
    expect(screen.getByRole('status').textContent).toMatch(/^The computer is taking/)
    act(() => {
      vi.advanceTimersByTime(1500)
    })
    expect(screen.getByRole('status').textContent).toMatch(/^The computer took/)
  })
})
