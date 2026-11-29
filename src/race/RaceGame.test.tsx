import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent, act } from '@testing-library/react'
import RaceGame from './RaceGame'
import * as analytics from '../shared/analytics'

beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
  window.history.replaceState(null, '', '/')
})

const status = () => screen.getByRole('status').textContent ?? ''
const say = (n: number) => fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Say ${n}:`) }))
const computer = () => act(() => {
  vi.advanceTimersByTime(1000)
})

describe('RaceGame', () => {
  it('starts at 0 with 1, 2 and 3 to choose from', () => {
    render(<RaceGame />)
    expect(screen.getByRole('heading', { name: 'Race to 21' })).toBeDefined()
    expect(document.querySelectorAll('.rc-cell.open')).toHaveLength(3)
    expect(screen.getByRole('button', { name: 'Say 3: add 3' })).toBeDefined()
    expect(screen.queryByRole('button', { name: /^Say 4:/ })).toBeNull()
  })

  it('plays a move and the computer jumps to a safe number', () => {
    const start = vi.spyOn(analytics, 'trackGameStart')
    render(<RaceGame />)
    say(2)
    expect(start).toHaveBeenCalledWith('race-to-21', 'human', 'race to 21, add 1-3')
    expect(status()).toMatch(/The computer adds 3 and says 5/)
    computer()
    expect(status()).toBe('The computer added 3 and said 5. Your move.')
    expect(screen.getByRole('img', { name: '5, said by the computer' })).toBeDefined()
    expect(screen.getByRole('img', { name: '2, said by you' })).toBeDefined()
  })

  it('wins by following the safe numbers', () => {
    render(<RaceGame />)
    for (const n of [1, 5, 9, 13, 17]) {
      say(n)
      computer()
    }
    expect(screen.getByRole('button', { name: /^Say 21:/ })).toBeDefined()
    say(21)
    expect(screen.getByText(/You said 21 first!/)).toBeDefined()
    expect(JSON.parse(localStorage.getItem('raceStats')!).humanWins).toBe(1)
    expect(screen.getByRole('link', { name: /Try Nim/ })).toBeDefined()
  })

  it('marks safe numbers and gives a hint', () => {
    render(<RaceGame />)
    fireEvent.click(screen.getByLabelText('Show safe numbers'))
    expect(screen.getByRole('button', { name: 'Say 1: add 1, safe number' })).toBeDefined()
    fireEvent.click(screen.getByRole('button', { name: 'Hint' }))
    expect(screen.getByText(/Hint: add/)).toBeDefined()
    expect(screen.getByRole('button', { name: 'Say 1: add 1, safe number, hint' })).toBeDefined()
  })

  it('changes the race from presets and opens linked races', () => {
    render(<RaceGame />)
    fireEvent.click(screen.getByRole('button', { name: /31, add 1–4/ }))
    expect(screen.getByRole('heading', { name: 'Race to 31' })).toBeDefined()
    expect(document.querySelectorAll('.rc-cell.open')).toHaveLength(4)
    cleanup()
    window.history.replaceState(null, '', '/race-to-21/?target=20&max=3')
    render(<RaceGame />)
    expect(screen.getByRole('heading', { name: 'Race to 20' })).toBeDefined()
  })

  it('keeps focus on the track while the computer moves', () => {
    render(<RaceGame />)
    const three = screen.getByRole('button', { name: /^Say 3:/ })
    three.focus()
    fireEvent.keyDown(three, { key: 'ArrowLeft' })
    expect(document.activeElement?.getAttribute('aria-label')).toMatch(/^Say 2:/)
    fireEvent.click(document.activeElement!)
    expect(document.activeElement?.getAttribute('aria-disabled')).toBe('true')
    computer()
    expect(document.activeElement?.getAttribute('aria-label')).toMatch(/^Say \d+:/)
  })
})
