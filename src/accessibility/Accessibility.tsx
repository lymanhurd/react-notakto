import { AccessibilitySettings } from '../shared/AccessibilityOptions';
import { CONTACT_EMAIL, contactClickAttrs } from '../shared/links';

const UPDATED = 'November 29, 2026';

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

export default function Accessibility() {
  return (
    <main className="privacy accessibility">
      <h1>Accessibility</h1>
      <p className="privacy-updated">Last updated {UPDATED}</p>

      <section className="privacy-summary" aria-label="Summary">
        <h2>The short version</h2>
        <ul>
          <li><strong>Every game can be played with a keyboard alone</strong>, and with a screen reader.</li>
          <li><strong>Screen readers hear the whole board</strong> described in words, and every move announced.</li>
          <li><strong>Settings below</strong> slow the computer down, enlarge the pieces, add numbers to colors, raise contrast, and stop animations.</li>
          <li>We aim to meet the <strong>WCAG 2.2 AA</strong> guidelines. If something gets in your way, please tell us.</li>
        </ul>
      </section>

      <section className="rules-card" aria-labelledby="a11y-settings-title">
        <h2 id="a11y-settings-title">Settings</h2>
        <p>
          These apply to every game and are saved in this browser. You can also change them from the
          Accessibility button at the top of each game.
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
          <li>The site has been checked with automated tools and keyboard testing. Testing with every screen reader is still in progress.</li>
          <li>The printable worksheets sold on Teachers Pay Teachers are separate PDFs and don&rsquo;t yet have the same support.</li>
        </ul>
      </section>

      <section className="rules-card">
        <h2>Tell us about a problem</h2>
        <p>
          If something on the site is hard to use with your setup, please email{' '}
          <a href={`mailto:${CONTACT_EMAIL}?subject=Accessibility`} {...contactClickAttrs('accessibility')}>{CONTACT_EMAIL}</a>{' '}
          and say which game, browser and assistive technology you were using. We&rsquo;ll do our best to fix it.
        </p>
      </section>
    </main>
  );
}
