import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import FriezeDemo from './FriezeDemo'

afterEach(cleanup)

describe('the frieze demo', () => {
  it('says whether a move works, records findings, and checks the group', async () => {
    const user = userEvent.setup()
    render(<FriezeDemo />)
    await user.click(screen.getByRole('button', { name: 'A A A A' }))

    await user.click(screen.getByRole('button', { name: 'Vertical mirror through a letter' }))
    expect(screen.getByRole('status')).toHaveTextContent('looks the same')
    expect(screen.getByRole('img', { name: /A repeated.*vertical mirror through a letter/ })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Horizontal mirror' }))
    expect(screen.getByRole('status')).toHaveTextContent('looks different')
    const findings = screen.getByRole('row', { name: /Your findings/ })
    expect(findings).toHaveTextContent('Your findingsNoYesNot triedNot tried')

    await user.click(screen.getByRole('button', { name: 'Jump' }))
    expect(screen.getByRole('status')).toHaveTextContent('Not quite')
    await user.click(screen.getByRole('button', { name: 'Sidle' }))
    expect(screen.getByRole('status')).toHaveTextContent('Yes: A repeated is a sidle (p1m1')
    expect(screen.getByRole('button', { name: /^A A A A,? named/ })).toBeInTheDocument()
  })
})
