import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import LetterSort from './LetterSort'
import { ALPHABETS, CATEGORIES, LETTERS, LETTER_CATEGORY, LETTER_PATHS, categoryOf, moveResult, named, wrongHint } from './letters'

afterEach(cleanup)

describe('letter categories', () => {
  it('puts all 26 letters in exactly one of the five groups', () => {
    expect(LETTERS).toHaveLength(26)
    expect(LETTERS.join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ')
    for (const l of LETTERS) expect(CATEGORIES.map(c => c.id)).toContain(LETTER_CATEGORY[l])
  })

  it("uses Lyman's examples: A, B, G, H and N, one per group", () => {
    expect(CATEGORIES.map(c => LETTER_CATEGORY[c.example])).toEqual(CATEGORIES.map(c => c.id))
    expect(['A', 'M', 'V', 'W'].every(l => categoryOf(l).id === 'ev')).toBe(true)
  })

  it('hints at a move the guess wrongly claims, or one it leaves out', () => {
    const all = CATEGORIES.find(c => c.id === 'all')!
    expect(wrongHint('A', all)).toContain('horizontal mirror')
    const none = CATEGORIES.find(c => c.id === 'e')!
    expect(wrongHint('N', none)).toContain('half turn')
  })
})

describe('Greek letters and symbols', () => {
  it('gives every character a drawing and a group', () => {
    for (const a of ALPHABETS) for (const ch of a.chars) {
      expect(LETTER_PATHS[ch], ch).toBeTruthy()
      expect(CATEGORIES.map(c => c.id), ch).toContain(LETTER_CATEGORY[ch])
    }
  })

  it('has the whole Greek alphabet in order, with names', () => {
    const greek = ALPHABETS.find(a => a.id === 'greek')!.chars
    expect(greek.join('')).toBe('ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ')
    expect(named('Γ')).toBe('Γ (gamma)')
    expect(named('Ο')).toBe('Ο (omicron)')
    expect(named('G')).toBe('G')
  })

  it('gives a Greek look-alike the same group as its Latin twin', () => {
    const pairs: [string, string][] = [['Α', 'A'], ['Β', 'B'], ['Ε', 'E'], ['Ζ', 'Z'], ['Η', 'H'], ['Ι', 'I'], ['Κ', 'K'],
      ['Μ', 'M'], ['Ν', 'N'], ['Ο', 'O'], ['Ρ', 'P'], ['Τ', 'T'], ['Υ', 'Y'], ['Χ', 'X']]
    for (const [g, l] of pairs) expect(LETTER_CATEGORY[g], g).toBe(LETTER_CATEGORY[l])
    const greek = ALPHABETS.find(a => a.id === 'greek')!.chars
    expect(new Set(greek.map(ch => LETTER_CATEGORY[ch])).size).toBe(5)
  })

  it('has symbols in all five groups', () => {
    const symbols = ALPHABETS.find(a => a.id === 'symbols')!.chars
    expect(new Set(symbols.map(ch => LETTER_CATEGORY[ch])).size).toBe(5)
  })
})

describe('move results in words', () => {
  it('says whether the letter looks the same', () => {
    expect(moveResult('A', 'v')).toBe('A flipped across a vertical line, left to right: it looks exactly the same as the original.')
    expect(moveResult('A', 'r')).toContain('looks different from the original. It is upside down')
    expect(moveResult('N', 'r')).toContain('looks exactly the same')
  })
})

describe('the sorting demo', () => {
  it('shows A first, explains a wrong group, and files A in the right one', async () => {
    const user = userEvent.setup()
    render(<LetterSort />)
    expect(screen.getByRole('img', { name: 'The letter A' })).toBeInTheDocument()

    expect(screen.getByRole('img', { name: /Empty box with the horizontal mirror marked/ })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Horizontal mirror$/ }))
    expect(screen.getByRole('img', { name: /^A flipped across a horizontal line.*looks different/ })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Its top and bottom have swapped.')

    // A second press replays the move rather than clearing the box.
    await user.click(screen.getByRole('button', { name: /Horizontal mirror$/ }))
    expect(screen.getByRole('img', { name: /^A flipped across a horizontal line/ })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^All four/ }))
    expect(screen.getByRole('status')).toHaveTextContent('Not quite')
    expect(screen.getByText('0 of 26 sorted')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^A vertical mirror/ }))
    expect(screen.getByRole('status')).toHaveTextContent('Yes: A keeps its look')
    expect(screen.getByText('Sorted: A')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'The letter B' })).toBeInTheDocument()
  })

  it('can sort the whole alphabet and start over', async () => {
    const user = userEvent.setup()
    render(<LetterSort />)
    for (const l of LETTERS) {
      const name = CATEGORIES.find(c => c.id === LETTER_CATEGORY[l])!.name
      await user.click(screen.getByRole('button', { name: new RegExp(`^${name}`) }))
    }
    expect(screen.getByText('All 26 letters are sorted.')).toBeInTheDocument()
    expect(screen.getByText('Sorted: H I O X')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Start over' }))
    expect(screen.getByText('0 of 26 sorted')).toBeInTheDocument()
  })

  it('switches to the Greek capitals and sorts them', async () => {
    const user = userEvent.setup()
    render(<LetterSort />)
    await user.selectOptions(screen.getByLabelText('Sort'), 'greek')
    expect(screen.getByRole('img', { name: 'The letter capital alpha' })).toBeInTheDocument()
    expect(screen.getByText('Original:', { exact: false })).toHaveTextContent('Original: alpha')
    expect(screen.getByRole('status')).toHaveTextContent('Which symmetries leave Α (alpha) looking the same?')
    expect(screen.getByText('0 of 24 sorted')).toBeInTheDocument()
    for (const ch of ALPHABETS.find(a => a.id === 'greek')!.chars) {
      const name = CATEGORIES.find(c => c.id === LETTER_CATEGORY[ch])!.name
      await user.click(screen.getByRole('button', { name: new RegExp(`^${name}`) }))
    }
    expect(screen.getByText('All 24 letters are sorted.')).toBeInTheDocument()
  })
})
