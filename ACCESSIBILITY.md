# Accessibility standard

Every game and page on lymanslogicgames.com aims to meet **WCAG 2.2 AA**.
**A new game isn't finished until it passes the checklist below.**
The public description is the /accessibility/ page (`src/accessibility/Accessibility.tsx`).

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

## What's in place (November 2026)

- **Automated checks:** axe-core runs on every page in the test suite. Contrast and reflow were checked in light and dark mode at 320 px.
- **Keyboard and screen readers:** every board is keyboard-playable and screen-reader-described. Moves are announced, and focus is managed through the computer's turn and the end of the game.
- **NoTakTo:** the canvas boards have an accessible button grid laid over them.
- **Settings:** an Accessibility button on every game opens the settings. They cover the computer's pace (normal, slow, wait for me), larger pieces, numbers and patterns with colors, high contrast and reduced motion. They are saved per browser.
- **Accessibility page:** /accessibility/ lists the keyboard controls, the known limits and a contact address.
