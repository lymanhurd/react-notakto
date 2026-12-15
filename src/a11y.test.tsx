import { describe, it, expect, afterEach } from 'vitest'
import { render, cleanup } from '@testing-library/react'
import axe from 'axe-core'
import type { ReactElement } from 'react'
import App from './App'
import NimGame from './nim/NimGame'
import WythoffGame from './wythoff/WythoffGame'
import SilverGame from './silver/SilverGame'
import ChompGame from './chomp/ChompGame'
import KaylesGame from './kayles/KaylesGame'
import GrundyGame from './grundy/GrundyGame'
import DailyChallenge from './daily/DailyChallenge'
import Progress from './progress/Progress'
import Privacy from './privacy/Privacy'
import About from './about/About'
import Contact from './contact/Contact'
import Accessibility from './accessibility/Accessibility'
import Landing from './landing/Landing'
import SumGame from './sum/SumGame'
import RaceGame from './race/RaceGame'
import Computing from './computing/Computing'
import Collatz from './computing/collatz/Collatz'
import CellularAutomata from './computing/cellular-automata/CellularAutomata'
import TagSystems from './computing/tag-systems/TagSystems'
import TuringMachines from './computing/turing-machines/TuringMachines'
import ComputingDaily from './computing/daily/ComputingDaily'
import Symmetry from './symmetry/Symmetry'
import LetterSymmetries from './symmetry/letters/LetterSymmetries'
import FriezeSymmetries from './symmetry/friezes/FriezeSymmetries'
import GlideSymmetries from './symmetry/glides/GlideSymmetries'
import CrystallographicRestriction from './symmetry/restriction/CrystallographicRestriction'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

/**
 * Automated WCAG A/AA checks with axe-core. jsdom has no layout, so color contrast,
 * target size and reflow are not checked here; they need a real browser.
 */
async function violations(ui: ReactElement) {
  const { container } = render(ui)
  const result = await axe.run(container, {
    runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
    rules: { 'color-contrast': { enabled: false } },
  })
  return result.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)
}

const pages: [string, () => ReactElement][] = [
  ['Notakto', () => <App />],
  ['Race to 21', () => <RaceGame />],
  ['Nim', () => <NimGame />],
  ['Misère Nim', () => <NimGame misere />],
  ["Wythoff's Nim", () => <WythoffGame />],
  ['Silver Dollar', () => <SilverGame />],
  ['Chomp', () => <ChompGame />],
  ['Kayles', () => <KaylesGame />],
  ["Grundy's Game", () => <GrundyGame />],
  ['Daily Challenge', () => <DailyChallenge />],
  ['Progress', () => <Progress />],
  ['Privacy', () => <Privacy />],
  ['About', () => <About />],
  ['Contact', () => <Contact />],
  ['Landing', () => <Landing />],
  ['Game Sums', () => <SumGame />],
  ['Accessibility', () => <Accessibility />],
  ['Computing in the Small', () => <Computing />],
  ['Collatz', () => <Collatz />],
  ['Cellular Automata', () => <CellularAutomata />],
  ['Tag Systems', () => <TagSystems />],
  ['Turing Machines', () => <TuringMachines />],
  ['Computing Puzzle of the Day', () => <ComputingDaily />],
  ['Symmetry', () => <Symmetry />],
  ['Letter Symmetries', () => <LetterSymmetries />],
  ['Frieze Patterns', () => <FriezeSymmetries />],
  ['Glide Reflections', () => <GlideSymmetries />],
  ['Crystallographic Restriction', () => <CrystallographicRestriction />],
]

describe('accessibility (axe-core)', () => {
  it.each(pages)('%s has no detectable WCAG A/AA violations', async (_name, ui) => {
    expect(await violations(ui())).toEqual([])
  })
})
