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

/** Guards the Computing lesson checklist in ACCESSIBILITY.md. */
const lessonFiles = import.meta.glob<string>(['./computing/*/*.tsx', '!./computing/*/*.test.tsx'], {
  query: '?raw', import: 'default', eager: true,
})
const lessonDirs = Object.keys(lessonFiles).filter(p => p.endsWith('/main.tsx')).map(p => p.split('/')[2])

describe('accessibility standard for Computing lessons', () => {
  it('finds the lessons', () => {
    expect(lessonDirs.length).toBeGreaterThanOrEqual(3)
  })

  it.each(lessonDirs)('%s has the settings button, a <main id="main"> and keyboard-usable pictures', name => {
    expect(lessonFiles[`./computing/${name}/main.tsx`]).toContain('<LessonTop />')
    const sources = Object.keys(lessonFiles).filter(p => p.split('/')[2] === name).map(p => lessonFiles[p]).join('\n')
    expect(sources).toContain('<main id="main"')
    // Every canvas is either a described picture or a keyboard widget with a description.
    for (const canvas of sources.match(/<canvas[\s\S]*?\/>/g) ?? []) {
      expect(canvas).toMatch(/aria-label=/)
      if (/onClick=/.test(canvas)) {
        expect(canvas).toMatch(/tabIndex=\{0\}/)
        expect(canvas).toMatch(/onKeyDown=/)
      }
    }
  })
})
