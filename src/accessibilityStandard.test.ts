import { describe, it, expect } from 'vitest'

/**
 * Guards the checklist in ACCESSIBILITY.md: every game page must have the
 * accessibility settings, a <main> landmark, and the shared board navigation.
 */
const files = import.meta.glob<string>(['./*/*.tsx', '!./*/*.test.tsx', './App.tsx'], {
  query: '?raw', import: 'default', eager: true,
})

const dirOf = (path: string) => path.split('/')[1]
const gameDirs = Object.keys(files)
  .filter(p => p.endsWith('/main.tsx') && files[p].includes('page-top'))
  .map(dirOf)

describe('accessibility standard for game pages', () => {
  it('finds the game pages', () => {
    expect(gameDirs.length).toBeGreaterThanOrEqual(8)
  })

  it.each(gameDirs)('%s has the settings button, a <main> landmark and keyboard boards', name => {
    const main = files[`./${name}/main.tsx`]
    expect(main).toContain('<AccessibilityOptions />')
    const sources = Object.keys(files).filter(p => dirOf(p) === name).map(p => files[p]).join('\n')
    expect(sources).toMatch(/<main[ >]/)
    expect(sources).toMatch(/useBoardNav|PartBoard|<NimGame/)
    expect(sources).toMatch(/BoardDescription|PartBoard|<NimGame/)
  })

  it('the NoTakTo page has the settings button too', () => {
    expect(files['./App.tsx']).toContain('<AccessibilityOptions />')
  })
})
