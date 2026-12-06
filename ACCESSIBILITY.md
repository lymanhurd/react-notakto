# Accessibility standard

Every game, lesson and page on lymanslogicgames.com aims to meet **WCAG 2.2 AA**.
**A new game or Computing lesson isn't finished until it passes its checklist below.**
The public description is the /accessibility/ page (`src/accessibility/Accessibility.tsx`).
Pages shared by both sections link to it with `withFrom('/accessibility/', section)`, so its back link
returns to the games or to Computing in the Small (`?from=computing`).

## Checklist for a new game

**Board**

- [ ] Every playable piece is a `<button>` with an `aria-label` that says what it does, such as "Row 2: take 3 stones" or "Move to (4, 7): take 3 from pile B". Add ", hint" when Hint suggests that move.
- [ ] Each piece has `data-row` and `data-col` (its row, and its position along the row), and the board element gets the ref from `useBoardNav(describe)`. This makes the board one Tab stop, with arrow keys, Home/End and D. It also keeps focus on the board when the focused piece is taken.
- [ ] Pieces use `aria-disabled` during the computer's turn, not `disabled`, so focus isn't dropped. Guard the click handler instead. Only pieces that can never be played (like Grundy's equal splits) use `disabled`, and they get no `data-row`.
- [ ] The board has `role="group"` (or `role="grid"` with rows and gridcells), an `aria-label`, and `aria-describedby` pointing at a `<BoardDescription>`. Its `text` describes the whole position in words, built with `useBoardDescription`.
- [ ] Colors never carry meaning alone. The labels and descriptions say it, and pattern mode (`html.a11y-patterns` in theme.css) shows it on screen. Add rules there for any new color-coded piece.

**Turns and results**

- [ ] The turn prompt is a `role="status"` paragraph. It announces your move, the computer's move ("The computer took 2 stones from row 1. Your move."), and the result.
- [ ] Use `useTurnGame`, or for a custom turn loop `useComputerPace`. Render `<ComputerGo waiting onGo />` in the controls so the Slow and Wait for me settings work.
- [ ] The Play again button gets the ref from `usePlayAgainFocus(phase)`.

**Page**

- [ ] `main.tsx` puts the game in `<main id="main">`, with the Home nav, `<AccessibilityOptions />`, Display mode and How to play in `.page-top`, and `<SiteFooter />`, which applies the saved settings.
- [ ] Text meets 4.5:1 contrast in light and dark mode. Use `--last-text`, not `--last`, for orange text. Targets are at least 24 × 24 px.
- [ ] Nothing scrolls sideways at 320 px wide. A wide board scrolls inside its own card.
- [ ] Animations stop under `prefers-reduced-motion` and under `html.a11y-calm`.
- [ ] The larger-pieces setting (`html.a11y-large` in theme.css) enlarges the new board's size variable.

**Tests and docs**

- [ ] Add the page to `src/a11y.test.tsx` (axe-core). Add a keyboard test like `src/shared/boardNav.test.tsx`.
- [ ] Add the game's keys to the table on the /accessibility/ page.
- [ ] Check it in a browser: play a whole game with only the keyboard, and listen with VoiceOver or NVDA if you can.

## Checklist for a new Computing lesson

The lessons in `src/computing/` are explorers rather than games: no opponent, but pictures, charts and
step-by-step runs. The same standard applies, adapted like this.

**Page**

- [ ] `main.tsx` renders `<LessonTop />` (the back link and `<AccessibilityOptions pace={false} />` in `.page-top`), the lesson, and `<SiteFooter showStore={false} />`, which applies the saved settings.
- [ ] The lesson's root is `<main id="main" className="lesson-page …">`, with one `<h1>`, and sections that have headings (a visually hidden one is fine).
- [ ] Every control is a real `<button>`, `<input>` or `<select>` with a visible label, or an `aria-label` when the label is a symbol (× or a fraction). Toggle buttons use `aria-pressed`; fold-out panels use `aria-expanded` and `aria-controls`.
- [ ] Popups are `<dialog>`s opened with `showModal()`: focus goes to Close, Escape closes them, and focus returns to the button that opened them (see `CategoryDialog.tsx`).
- [ ] Use landmarks sparingly: a rule table beside the display is a plain `<div>` with a `<caption>`, not an `<aside>` inside `<main>`.

**Pictures and charts**

- [ ] Every `<canvas>` and chart `<svg>` has a text alternative: `role="img"` and an `aria-label` that summarizes what it shows (rule, start, size, highest point, how the run ends), plus a `<figcaption>` that says the same for everyone.
- [ ] A color key is written out in words ("a is blue, b is orange"), not only shown as swatches.
- [ ] A picture that does something on click works from the keyboard too: `tabIndex={0}`, `role="application"` with an `aria-roledescription`, an `aria-describedby` hint listing the keys, and an `onKeyDown` with the arrow keys (Shift for 10 at a time), Home/End, Page Up/Page Down and Enter/Space. A visible cursor shows where the keys are, and a polite live region says what the cursor is on. See the cellular automaton picture and the Every start chart. `accessibilityStandard.test.ts` checks that a clickable canvas has `tabIndex` and `onKeyDown`.
- [ ] Lists of steps say each step in words for screen readers (visually hidden text; the drawn row is `aria-hidden`), such as "Step 1: first symbol a, append a b b b, erase 2, giving …".
- [ ] A region that scrolls (a step list, a tall picture) has `tabIndex={0}` and a label, so keyboard users can scroll it, and a `:focus-visible` outline.

**Running and announcing**

- [ ] The status line under the controls is `role="status"`. It says what each step did and how the run ended. While Play is running it gets `aria-live="off"`, so a screen reader isn't flooded, and the result is read when the run stops.
- [ ] Results (halts, cycles, grows) are said in words as well as by the colored label.

**Color, size and motion**

- [ ] Text meets 4.5:1 and graphics that carry meaning 3:1, in light and dark mode. Dim erased or pending symbols with `--muted`, not `opacity`.
- [ ] Colors never carry meaning alone: add a shape or line style, and add a rule under `html.a11y-patterns` for the lesson (the Collatz lesson's odd numbers, the tag system's appended symbols).
- [ ] The lesson's cells or numbers grow under `html.a11y-large`.
- [ ] Animations and transitions stop under `prefers-reduced-motion` and `html.a11y-calm`, and smooth scrolling checks both (see `reduceMotion()` in `Collatz.tsx`).
- [ ] Nothing scrolls sideways at 320 px wide; wide pictures scroll inside their own box.

**Tests and docs**

- [ ] Add the lesson to `src/a11y.test.tsx` (axe-core); `accessibilityStandard.test.ts` finds it by its `main.tsx`.
- [ ] Add keyboard tests for any keyboard picture, like the ones in `CellularAutomata.test.tsx` and `Collatz.test.tsx`.
- [ ] Add the lesson's keys to the lessons table on the /accessibility/ page.
- [ ] Check it in a browser: run axe with color contrast on, in light and dark mode, at 1280 and 320 px, and with the settings on; then explore the lesson with only the keyboard.

## What's in place (December 2026)

- **Automated checks:** axe-core runs on every page in the test suite. Contrast and reflow were checked in light and dark mode at 320 px. The Computing lessons were also checked with axe in a real browser (contrast on) in light and dark mode, at 1280 and 320 px, with and without the high-contrast, patterns and larger-pieces settings, after running steps, switching views and opening popups.
- **Keyboard and screen readers:** every board is keyboard-playable and screen-reader-described. Moves are announced, and focus is managed through the computer's turn and the end of the game.
- **NoTakTo:** the canvas boards have an accessible button grid laid over them.
- **Computing lessons:** each has the Accessibility button (without the pace setting) and a `<main id="main">`. The cellular automaton picture and the Collatz Every start chart work from the keyboard with a visible cursor and spoken readout. Step lists are read in words, scrolling regions are focusable, pictures and charts have summaries and written color keys, and the status line stays quiet during Play. Property popups return focus to their button.
- **Settings:** an Accessibility button on every game and lesson opens the settings. They cover the computer's pace (normal, slow, wait for me), larger pieces, numbers and patterns with colors, high contrast and reduced motion. They are saved per browser.
- **Accessibility page:** /accessibility/ lists the keyboard controls for games and lessons, the known limits and a contact address.

## Known limits

- Large lesson pictures (up to 801 × 401 cells, or 100,000 dots) are summarized rather than read point by point; the keyboard cursor reads one cell or start at a time.
- The tag-system picture uses the Okabe–Ito palette, whose yellow is pale on the light background. The key names each color and the Step list shows the same run as letters.
