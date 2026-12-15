import { AccessibilitySettings } from '../shared/AccessibilityOptions';
import { CONTACT_EMAIL, contactClickAttrs } from '../shared/links';

const UPDATED = 'December 8, 2026';

const GAME_KEYS: { game: string; href: string; keys: string }[] = [
  { game: 'Race to 21', href: '/race-to-21/', keys: 'Left/Right move between the numbers you can say next; Enter says that number.' },
  { game: 'Nim and Misère Nim', href: '/nim/', keys: 'Left/Right move along a row, Up/Down change rows. Enter picks a stone (it and every stone to its right); Enter again, or Take, confirms. Escape cancels.' },
  { game: "Wythoff's Nim", href: '/wythoff/', keys: 'On the grid, the arrow keys move between the squares you can reach; Enter moves the marker there. In the piles view, Up/Down choose pile A, both piles, or pile B.' },
  { game: 'Silver Dollar', href: '/silver/', keys: 'Left/Right move along the strip. Enter picks up a coin, then Left moves to the squares it can slide to; Enter slides it. Escape puts the coin back.' },
  { game: 'Chomp', href: '/chomp/', keys: 'The arrow keys move around the bar; Enter bites there (that square and every square above and to its right).' },
  { game: 'Kayles', href: '/kayles/', keys: 'Left/Right move along the pins and the links between them; Enter knocks down a pin, or both pins at a link.' },
  { game: "Grundy's Game", href: '/grundy/', keys: 'Left/Right move between the gaps in a group, Up/Down between groups; Enter splits the group at that gap.' },
  { game: 'NoTakTo', href: '/notakto/', keys: 'Tab moves from board to board; the arrow keys move between the nine squares; Enter or Space plays an X.' },
  { game: 'Game Sums', href: '/sum/', keys: 'Each game in the sum is its own board: Tab between them, and use that game’s keys inside.' },
  { game: 'Daily Challenge', href: '/daily/', keys: 'As in Nim (or Wythoff’s Nim): the arrow keys move between stones and Enter plays your answer.' },
];

const LESSON_KEYS: { lesson: string; href: string; keys: string }[] = [
  { lesson: 'The Collatz Problem', href: '/computing/collatz/', keys: 'Step, Play, Back and Skip to the end are buttons. Tab to the path to scroll it with the arrow keys. On the Every start chart, Left/Right select the next start and say how many steps it takes (Shift for 10 at a time, Page Up/Page Down further, Home/End to the ends); Enter, or the Run button below the chart, runs the selected start.' },
  { lesson: 'Tag Systems', href: '/computing/tag-systems/', keys: 'Step (or Append and Erase, when steps are shown in stages), Play, Back and Skip to the end are buttons. Tab to the step list or the picture to scroll it with the arrow keys.' },
  { lesson: 'Cellular Automata', href: '/computing/cellular-automata/', keys: 'Tab to the picture, then the arrow keys move a cursor from cell to cell (Shift for 10 at a time, Page Up/Page Down for 10 steps, Home/End to the ends of a step). Enter or Space flips that cell; D describes the picture. The rule bits are buttons: Enter flips a bit. Escape closes a property popup.' },
  { lesson: 'Turing Machines and Busy Beavers', href: '/computing/turing-machines/', keys: 'Step, Play, Reset and Skip to the end are buttons. In the rule table, Write and Move are buttons that switch with Enter or Space, and Next is a menu (Up/Down change the state). Tab to the tape to scroll it with the arrow keys.' },
  { lesson: 'Puzzle of the Day', href: '/computing/daily/', keys: 'Every answer is a button or a number box: Tab to it, then Enter checks it. Each cellular automaton picture has a text version that reads it row by row, and the eight neighborhood buttons in “Find the rule” switch on and off with Enter or Space.' },
];

export default function Accessibility() {
  return (
    <main className="privacy accessibility">
      <h1>Accessibility</h1>
      <p className="privacy-updated">Last updated {UPDATED}</p>

      <section className="privacy-summary" aria-label="Summary">
        <h2>The short version</h2>
        <ul>
          <li><strong>Every game can be played, and every Computing lesson explored, with a keyboard alone</strong>, and with a screen reader.</li>
          <li><strong>Screen readers hear the whole board</strong> described in words, and every move announced. In the lessons, every step and picture has a description in words.</li>
          <li><strong>Settings below</strong> slow the computer down, enlarge the pieces, add numbers and patterns to colors, raise contrast, and stop animations.</li>
          <li>We aim to meet the <strong>WCAG 2.2 AA</strong> guidelines. If something gets in your way, please tell us.</li>
        </ul>
      </section>

      <section className="rules-card" aria-labelledby="a11y-settings-title">
        <h2 id="a11y-settings-title">Settings</h2>
        <p>
          These apply to every game and every Computing lesson, and are saved in this browser. You can also change
          them from the Accessibility button at the top of each game and lesson. The lessons have no computer
          opponent, so the computer&rsquo;s pace doesn&rsquo;t apply there.
        </p>
        <AccessibilitySettings />
      </section>

      <section className="rules-card">
        <h2>Playing with a keyboard</h2>
        <p>
          Each board is a single stop when you press <kbd>Tab</kbd>. Inside it, the arrow keys move between
          pieces, <kbd>Home</kbd> and <kbd>End</kbd> jump to the ends of a row, and <kbd>Enter</kbd> or{' '}
          <kbd>Space</kbd> plays. Press <kbd>D</kbd> on a board to hear it described. With the{' '}
          <em>Wait for me</em> setting, press <kbd>C</kbd> (or the button) to let the computer take its turn.
        </p>
        <table className="a11y-keys">
          <caption className="visually-hidden">Keyboard controls for each game</caption>
          <thead>
            <tr><th scope="col">Game</th><th scope="col">Keys</th></tr>
          </thead>
          <tbody>
            {GAME_KEYS.map(g => (
              <tr key={g.game}>
                <th scope="row"><a href={g.href}>{g.game}</a></th>
                <td>{g.keys}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="rules-card" id="computing" aria-labelledby="a11y-computing-title">
        <h2 id="a11y-computing-title">Exploring the Computing lessons</h2>
        <p>
          The lessons in <a href="/computing/">Computing in the Small</a> are worked with ordinary buttons, fields and
          menus, so <kbd>Tab</kbd>, <kbd>Enter</kbd> and <kbd>Space</kbd> reach everything. The pictures that
          respond to a click also respond to the keyboard:
        </p>
        <table className="a11y-keys">
          <caption className="visually-hidden">Keyboard controls for each lesson</caption>
          <thead>
            <tr><th scope="col">Lesson</th><th scope="col">Keys</th></tr>
          </thead>
          <tbody>
            {LESSON_KEYS.map(l => (
              <tr key={l.lesson}>
                <th scope="row"><a href={l.href}>{l.lesson}</a></th>
                <td>{l.keys}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <ul className="rules">
          <li>Each step is read in words: &ldquo;Step 3: 10, even&rdquo; in the Collatz path, and &ldquo;Step 1: first symbol a, append a b b b, erase 2, giving &hellip;&rdquo; in a tag system.</li>
          <li>Each picture and chart has a summary in words (what it shows, the highest point, how a run ends), and its key is written out, not only shown in color.</li>
          <li>The line under the controls says what happens at each step. While Play runs, it stays quiet, and the result is read when the run stops.</li>
          <li>With <em>Numbers and patterns with colors</em> on, odd numbers in the Collatz lesson get a double border and hollow points, and appended symbols in a tag system are underlined.</li>
        </ul>
      </section>

      <section className="rules-card">
        <h2>With a screen reader</h2>
        <ul className="rules">
          <li>Each board has a description in words (the rows, piles, coins or groups), read when you reach it. A hidden &ldquo;Describe board&rdquo; button, or <kbd>D</kbd>, reads it again.</li>
          <li>Every piece says what it does: &ldquo;Row 2: take 3 stones&rdquo;, &ldquo;Move to (4, 7): take 3 from pile B&rdquo;. Suggested moves say &ldquo;hint&rdquo;.</li>
          <li>The line under the controls announces your move, the computer&rsquo;s move, and the result.</li>
          <li>Focus stays on the board while the computer thinks, and moves to &ldquo;Play again&rdquo; when the game ends.</li>
        </ul>
      </section>

      <section className="rules-card">
        <h2>What we know isn&rsquo;t perfect yet</h2>
        <ul className="rules">
          <li>In NoTakTo the computer answers at once, so the pace setting doesn&rsquo;t apply there; its move is announced and stays highlighted.</li>
          <li>Wythoff&rsquo;s 16 &times; 16 grid is tight on narrow phones; it scrolls inside its card, and the piles view is easier there.</li>
          <li>The large pictures in the Computing lessons (a cellular automaton of up to 801 &times; 401 cells, the Every start chart of up to 100,000 dots) are summarized in words rather than read point by point. The keyboard cursor reads one cell, or one selected start, at a time.</li>
          <li>Some colors in the tag-system picture, such as yellow, are pale against the background. The key names every color, and the Step list shows the same run as letters.</li>
          <li>The site has been checked with automated tools and keyboard testing. Testing with every screen reader is still in progress.</li>
          <li>The printable worksheets sold on Teachers Pay Teachers are separate PDFs and don&rsquo;t yet have the same support.</li>
        </ul>
      </section>

      <section className="rules-card">
        <h2>Tell us about a problem</h2>
        <p>
          If something on the site is hard to use with your setup, please email{' '}
          <a href={`mailto:${CONTACT_EMAIL}?subject=Accessibility`} {...contactClickAttrs('accessibility')}>{CONTACT_EMAIL}</a>{' '}
          and say which game or lesson, browser and assistive technology you were using. We&rsquo;ll do our best to fix it.
        </p>
      </section>
    </main>
  );
}
