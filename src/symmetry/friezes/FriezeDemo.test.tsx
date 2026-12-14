import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import FriezeDemo from './FriezeDemo'
import { PART_TWO } from './friezes'

afterEach(cleanup)

describe('the frieze demo', () => {
  it('picks a mirror on the strip, records findings, rules out groups, and checks the group', async () => {
    const user = userEvent.setup()
    render(<FriezeDemo level={PART_TWO} />)
    await user.click(screen.getByRole('button', { name: 'A A A A' }))

    // Two steps: the button shows the places, then a place is chosen.
    await user.click(screen.getByRole('button', { name: /^Vertical mirror/ }))
    expect(screen.getByRole('status')).toHaveTextContent('Where should the mirror go?')
    await user.click(screen.getByRole('button', { name: /^Mirror through letter 4\b/ }))
    expect(screen.getByRole('status')).toHaveTextContent('looks the same')
    expect(screen.getByRole('img', { name: /A repeated.*vertical mirror through the middle of a letter/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Mirror through letter 4\b/ })).toBeNull()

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
    screen.getByRole('button', { name: /^Half-turn centre between letters 4 and 5\b/ }).focus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('status')).toHaveTextContent('half turn about a point between two letters: every letter lands exactly')
  })
})

describe('partial findings', () => {
  it('settles a single repeated letter with one mirror', async () => {
    const user = userEvent.setup()
    render(<FriezeDemo />)
    // G G G: one mirror is enough, because every mirror acts the same.
    await user.click(screen.getByRole('button', { name: /^Vertical mirror/ }))
    await user.click(screen.getByRole('button', { name: /^Mirror between letters 4 and 5/ }))
    expect(screen.getByRole('row', { name: /Your findings/ })).toHaveTextContent('Your findingsNot known yetNoNot known yet')
    expect(screen.getByRole('button', { name: 'Sidle, ruled out' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Spinning jump, ruled out' })).toBeDisabled()
  })

  it('shows how many kinds of place have been tried, and marks tried places', async () => {
    const user = userEvent.setup()
    render(<FriezeDemo level={PART_TWO} />)
    // F and upside-down F: a mirror through a letter fails, but one between letters hasn't been tried yet.
    await user.click(screen.getByRole('button', { name: /^Vertical mirror/ }))
    await user.click(screen.getByRole('button', { name: /^Mirror through letter 4\b/ }))
    expect(screen.getByRole('row', { name: /Your findings/ })).toHaveTextContent('Not yet: 1 of 2 kinds of place tried')
    expect(screen.getByRole('button', { name: 'Sidle' })).toBeEnabled()

    await user.click(screen.getByRole('button', { name: /^Vertical mirror/ }))
    expect(screen.getByRole('button', { name: /^Mirror through letter 4, kind 1 of 2, tried: looks different/ })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^Mirror between letters 4 and 5,/ }))
    expect(screen.getByRole('button', { name: 'Sidle, ruled out' })).toBeDisabled()
  })
})

describe('places to try', () => {
  it('offers one place of each kind, not a crowd of lines closer than any real mirrors', async () => {
    const user = userEvent.setup()
    render(<FriezeDemo />)
    // One letter repeated: through a letter, and between two.
    await user.click(screen.getByRole('button', { name: /^Vertical mirror/ }))
    expect(screen.getAllByRole('button', { name: /^Mirror / })).toHaveLength(2)
    // Egg and dart repeats every two shapes: two kinds of place.
    await user.click(screen.getByRole('button', { name: 'Egg and dart' }))
    await user.click(screen.getByRole('button', { name: /^Half turn/ }))
    expect(screen.getAllByRole('button', { name: /^Half-turn centre / })).toHaveLength(2)
  })

  it('draws two families once a mirror works: copies a repeat apart, and a second family half a repeat over', async () => {
    const user = userEvent.setup()
    const { container } = render(<FriezeDemo />)
    await user.click(screen.getByRole('button', { name: 'Egg and dart' }))
    await user.click(screen.getByRole('button', { name: /^Vertical mirror/ }))
    await user.click(screen.getByRole('button', { name: /^Mirror through shape 4\b/ }))
    const xs = (cls: string) => [...container.querySelectorAll(`.frieze-strip line.${cls}`)].map(l => Number(l.getAttribute('x1')))
    // Egg and dart repeats every two shapes (200 units): the chosen family through every egg,
    // the second family through every dart, 100 units over.
    const first = xs('family-first'), second = xs('family-second')
    expect(first).toContain(450)
    expect(first.slice(1).map((x, i) => x - first[i])).toEqual(Array(first.length - 1).fill(200))
    expect(second.slice(1).map((x, i) => x - second[i])).toEqual(Array(second.length - 1).fill(200))
    expect(second.map(x => (x - 450 + 1000) % 200)).toEqual(Array(second.length).fill(100))
  })
})

describe('the two parts', () => {
  it('leaves glide reflections out of part 1', () => {
    render(<FriezeDemo />)
    expect(screen.queryByRole('button', { name: /^Glide reflection/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /^Step/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /^F and upside-down F/ })).toBeNull()
    expect(screen.getAllByRole('row')).toHaveLength(1 + 1 + 5)
  })

  it('offers Greek borders as more part 1 problems', async () => {
    const user = userEvent.setup()
    render(<FriezeDemo />)
    const rows = screen.getAllByRole('group', { name: /^Pattern:/ })
    expect(rows.map(r => r.getAttribute('aria-label'))).toEqual(['Pattern: one letter repeated', 'Pattern: greek borders'])
    await user.click(screen.getByRole('button', { name: 'Egg and dart' }))
    // A mirror through an egg works; one between an egg and a dart does not.
    await user.click(screen.getByRole('button', { name: /^Vertical mirror/ }))
    await user.click(screen.getByRole('button', { name: /^Mirror between shapes 4 and 5\b/ }))
    expect(screen.getByRole('status')).toHaveTextContent('the shapes don\'t land on matching shapes')
    await user.click(screen.getByRole('button', { name: /^Vertical mirror/ }))
    await user.click(screen.getByRole('button', { name: /^Mirror through shape 4\b/ }))
    expect(screen.getByRole('status')).toHaveTextContent('through the middle of a shape: every shape lands exactly on a matching shape')
    await user.click(screen.getByRole('button', { name: 'Sidle' }))
    expect(screen.getByRole('status')).toHaveTextContent('Yes: egg and dart')
  })

  it('offers more glide patterns in part 2', async () => {
    const user = userEvent.setup()
    render(<FriezeDemo level={PART_TWO} />)
    await user.click(screen.getByRole('button', { name: 'Spirals four ways' }))
    await user.click(screen.getByRole('button', { name: /^Glide reflection/ }))
    expect(screen.getByRole('status')).toHaveTextContent('so this glide is a new symmetry')
    await user.click(screen.getByRole('button', { name: 'Spinning sidle' }))
    expect(screen.getByRole('status')).toHaveTextContent('Yes:')
  })

  it('finds a glide in part 2 that works although the flip alone does not', async () => {
    const user = userEvent.setup()
    render(<FriezeDemo level={PART_TWO} />)
    await user.click(screen.getByRole('button', { name: /^F and upside-down F/ }))
    await user.click(screen.getByRole('button', { name: /^Horizontal mirror/ }))
    expect(screen.getByRole('status')).toHaveTextContent('looks different')
    await user.click(screen.getByRole('button', { name: /^Glide reflection/ }))
    expect(screen.getByRole('status')).toHaveTextContent('flipped top to bottom and then slid along by half a repeat')
    expect(screen.getByRole('status')).toHaveTextContent('the flip on its own does not work here, so this glide is a new symmetry'.replace(/^t/, 'T'))
    expect(screen.getAllByRole('row')).toHaveLength(1 + 1 + 7)
  })
})
