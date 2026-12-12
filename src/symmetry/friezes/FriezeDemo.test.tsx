import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import FriezeDemo from './FriezeDemo'

afterEach(cleanup)

describe('the frieze demo', () => {
  it('picks a mirror on the strip, records findings, rules out groups, and checks the group', async () => {
    const user = userEvent.setup()
    render(<FriezeDemo />)
    await user.click(screen.getByRole('button', { name: 'A A A A' }))

    // Two steps: the button shows the places, then a place is chosen.
    await user.click(screen.getByRole('button', { name: /^Vertical mirror/ }))
    expect(screen.getByRole('status')).toHaveTextContent('Where should the mirror go?')
    await user.click(screen.getByRole('button', { name: 'Mirror through letter 4' }))
    expect(screen.getByRole('status')).toHaveTextContent('looks the same')
    expect(screen.getByRole('img', { name: /A repeated.*vertical mirror through the middle of a letter/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Mirror through letter 4' })).toBeNull()

    // Knowing there are vertical mirrors rules out hop, step, jump and spinning hop.
    for (const name of ['Hop', 'Step', 'Jump', 'Spinning hop']) {
      expect(screen.getByRole('button', { name: `${name}, ruled out` })).toBeDisabled()
    }
    expect(screen.getByRole('button', { name: 'Sidle' })).toBeEnabled()

    await user.click(screen.getByRole('button', { name: /^Horizontal mirror/ }))
    expect(screen.getByRole('status')).toHaveTextContent('looks different')
    expect(screen.getByRole('row', { name: /Your findings/ })).toHaveTextContent('Your findingsNoYesNot known yetNot known yet')
    expect(screen.getByRole('button', { name: 'Spinning jump, ruled out' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Spinning sidle' }))
    expect(screen.getByRole('status')).toHaveTextContent('Not quite')
    await user.click(screen.getByRole('button', { name: 'Sidle' }))
    expect(screen.getByRole('status')).toHaveTextContent('Yes: A repeated is a sidle (p1m1')
    expect(screen.getByRole('button', { name: /^A A A A,? named/ })).toBeInTheDocument()
  })

  it('lets the keyboard choose a half-turn centre', async () => {
    const user = userEvent.setup()
    render(<FriezeDemo />)
    await user.click(screen.getByRole('button', { name: 'N N N N' }))
    await user.click(screen.getByRole('button', { name: /^Half turn/ }))
    screen.getByRole('button', { name: 'Half-turn centre between letters 3 and 4' }).focus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('status')).toHaveTextContent('half turn about a point between two letters: every letter lands exactly')
  })
})
