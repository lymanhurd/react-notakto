import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent, act } from '@testing-library/react'
import DisplayMode from './DisplayMode'
import NimGame from '../nim/NimGame'

const isOn = () => document.documentElement.classList.contains('display-mode')

beforeEach(() => {
  localStorage.clear()
  window.history.replaceState(null, '', '/nim/?rows=3,4,5')
  vi.useFakeTimers()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  window.history.replaceState(null, '', '/')
})

function page() {
  return render(
    <div className="page">
      <div className="page-top"><DisplayMode game="nim" /></div>
      <main><NimGame /></main>
    </div>,
  )
}

describe('DisplayMode', () => {
  it('turns on from the button, adds ?display=1 and keeps the other settings', () => {
    page()
    expect(isOn()).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Display mode' }))
    expect(isOn()).toBe(true)
    const params = new URLSearchParams(window.location.search)
    expect(params.get('display')).toBe('1')
    expect(params.get('rows')).toBe('3,4,5')
    expect(screen.getByRole('region', { name: 'Display mode' })).toBeDefined()
  })

  it('starts on when the address has ?display=1', () => {
    window.history.replaceState(null, '', '/nim/?display=1')
    page()
    expect(isOn()).toBe(true)
  })

  it('Exit button and Esc both leave display mode and clear the address', () => {
    window.history.replaceState(null, '', '/nim/?display=1')
    page()
    fireEvent.click(screen.getByRole('button', { name: /Exit display mode/ }))
    expect(isOn()).toBe(false)
    expect(window.location.search).toBe('')

    fireEvent.click(screen.getByRole('button', { name: 'Display mode' }))
    expect(isOn()).toBe(true)
    fireEvent.keyDown(window, { key: 'Escape' })
    act(() => { vi.runOnlyPendingTimers() })
    expect(isOn()).toBe(false)
  })

  it('Esc with stones selected only drops the selection', () => {
    window.history.replaceState(null, '', '/nim/?display=1')
    page()
    fireEvent.click(screen.getByRole('button', { name: 'Row 1: take 2 stones' }))
    expect(screen.getByRole('button', { name: 'Take 2' })).toBeDefined()
    fireEvent.keyDown(window, { key: 'Escape' })
    act(() => { vi.runOnlyPendingTimers() })
    expect(screen.queryByRole('button', { name: 'Take 2' })).toBeNull()
    expect(isOn()).toBe(true)
    fireEvent.keyDown(window, { key: 'Escape' })
    act(() => { vi.runOnlyPendingTimers() })
    expect(isOn()).toBe(false)
  })
})
