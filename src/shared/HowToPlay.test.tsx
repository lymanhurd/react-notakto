import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup, act, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import HowToPlay, { SEEN_KEY, STEP_MS } from './HowToPlay'
import { WALKTHROUGHS } from './walkthroughs'
import { trackGameEnd } from './analytics'

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.useRealTimers()
})

describe('HowToPlay', () => {
  it('invites a first-time visitor once per game', () => {
    render(<HowToPlay game="nim" />)
    expect(screen.getByText(/New to Nim\?/)).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem(SEEN_KEY)!)).toEqual({ nim: true })
    cleanup()
    render(<HowToPlay game="nim" />)
    expect(screen.queryByText(/New to Nim\?/)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'How to play' })).toBeInTheDocument()
  })

  it('does not invite a player who already has a score', () => {
    localStorage.setItem('chompStats', JSON.stringify({ humanWins: 1, computerWins: 0 }))
    render(<HowToPlay game="chomp" />)
    expect(screen.queryByText(/New to Chomp\?/)).not.toBeInTheDocument()
  })

  it('hides the invitation once a game is finished, but not after a quit', () => {
    render(<HowToPlay game="silver" />)
    act(() => trackGameEnd('silver', 'computer', true))
    expect(screen.getByText(/New to Silver Dollar Game\?/)).toBeInTheDocument()
    act(() => trackGameEnd('silver', 'human'))
    expect(screen.queryByText(/New to Silver Dollar Game\?/)).not.toBeInTheDocument()
  })

  it('"No thanks" hides the invitation without opening the walkthrough', async () => {
    render(<HowToPlay game="kayles" />)
    await userEvent.click(screen.getByRole('button', { name: 'No thanks' }))
    expect(screen.queryByText(/New to Kayles\?/)).not.toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('steps through the walkthrough and returns focus when closed', async () => {
    render(<HowToPlay game="nim" />)
    const button = screen.getByRole('button', { name: 'How to play' })
    await userEvent.click(button)
    const dialog = screen.getByRole('dialog', { name: 'How to play Nim' })
    expect(dialog).toHaveTextContent('Step 1 of 7')
    expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus()
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(dialog).toHaveTextContent('Step 2 of 7')
    await userEvent.keyboard('{ArrowLeft}')
    expect(dialog).toHaveTextContent('Step 1 of 7')
    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await act(() => new Promise(r => setTimeout(r, 5)))
    expect(button).toHaveFocus()
  })

  it('plays by itself until paused', () => {
    vi.useFakeTimers()
    render(<HowToPlay game="wythoff" />)
    fireEvent.click(screen.getByRole('button', { name: 'Show me how' }))
    const dialog = screen.getByRole('dialog')
    act(() => { vi.advanceTimersByTime(STEP_MS) })
    expect(dialog).toHaveTextContent('Step 2 of 5')
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    act(() => { vi.advanceTimersByTime(STEP_MS * 3) })
    expect(dialog).toHaveTextContent('Step 2 of 5')
  })

  it.each(Object.keys(WALKTHROUGHS))('%s: every step renders, and the dialog passes axe', async game => {
    render(<HowToPlay game={game} />)
    fireEvent.click(screen.getByRole('button', { name: 'How to play' }))
    const steps = WALKTHROUGHS[game].steps.length
    for (let i = 1; i < steps; i++) fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByRole('dialog')).toHaveTextContent(`Step ${steps} of ${steps}`)
    const result = await axe.run(document.body, {
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
      rules: { 'color-contrast': { enabled: false } },
    })
    expect(result.violations.map(v => v.id)).toEqual([])
    fireEvent.click(screen.getByRole('button', { name: 'Start playing' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
