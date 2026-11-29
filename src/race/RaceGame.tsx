import { useState } from 'react';
import {
  applyMove,
  choices,
  clampRules,
  computerMove,
  isGameOver,
  isSafe,
  legalMoves,
  MAX_MAX,
  MAX_TARGET,
  MIN_MAX,
  MIN_TARGET,
  PRESETS,
  randomRules,
  rulesLabel,
  safeNumbers,
  start,
  total,
  trackColumns,
  winningMove,
} from './logic';
import type { Add, Race, Rules } from './logic';
import { BoardDescription, ComputerGo, CopyLinkButton, NextSteps, ResultBanner, Scoreboard } from '../shared/GameParts';
import type { Player } from '../shared/GameParts';
import { useBoardNav } from '../shared/useBoardNav';
import { keyboardFocus } from '../shared/keyboardFocus';
import { useBoardDescription } from '../shared/useBoardDescription';
import { usePlayAgainFocus } from '../shared/usePlayAgainFocus';
import { intParam } from '../shared/position';
import { load, save } from '../shared/storage';
import { useTurnGame } from '../shared/useTurnGame';

const PREFS_KEY = 'racePrefs';

interface Prefs {
  rules: Rules;
  /** Mark the safe numbers on the track. */
  showSafe: boolean;
}

/** A link like ?target=21&max=3 sets the race. */
function linked(p: Prefs): Prefs {
  const target = intParam('target', MIN_TARGET, MAX_TARGET);
  const max = intParam('max', MIN_MAX, MAX_MAX);
  return target !== null && max !== null ? { ...p, rules: clampRules({ target, max }) } : p;
}

/** A longer race, or bigger steps, to try after a win. */
function harder({ target, max }: Rules): Rules | null {
  if (target === 21 && max === 3) return { target: 31, max: 4 };
  if (target < 40) return clampRules({ target: target + 9, max });
  if (max < MAX_MAX) return clampRules({ target, max: max + 1 });
  return null;
}

const other = (p: Player): Player => (p === 'human' ? 'computer' : 'human');

export default function RaceGame() {
  const [prefs, setPrefsState] = useState<Prefs>(() =>
    linked(load(PREFS_KEY, { rules: { target: 21, max: 3 }, showSafe: false })));
  const setPrefs = (p: Prefs) => {
    setPrefsState(p);
    save(PREFS_KEY, p);
  };
  const rules = clampRules(prefs.rules);

  const game = useTurnGame<Race, Add>({
    initial: start(rules),
    apply: applyMove,
    isOver: isGameOver,
    computerMove,
    statsKey: 'raceStats',
    game: 'race-to-21',
    describeStart: r => `race to ${r.target}, add 1-${r.max}`,
    helpersOn: prefs.showSafe,
  });
  const race = game.state;
  const now = total(race);
  // Who said the first number, so each number on the track can say who said it.
  const [starter, setStarter] = useState<Player>('human');
  const saidBy = (i: number): Player => (i % 2 === 0 ? starter : other(starter));

  const [hover, setHover] = useState<number | null>(null);
  const [hint, setHint] = useState<number | 'none' | null>(null);

  function play(add: Add) {
    setHover(null);
    setHint(null);
    game.playHuman(add);
  }

  function restart(next: Rules) {
    const r = clampRules(next);
    setPrefs({ ...prefs, rules: r });
    setHover(null);
    setHint(null);
    setStarter('human');
    game.reset(start(r));
  }

  function showHint() {
    game.markHint();
    const win = winningMove(race);
    setHint(win === null ? 'none' : now + win);
  }

  const reachable = new Set(legalMoves(race).map(a => now + a));
  const preview = game.humanToMove ? hover : null;
  const pendingTo = game.pending !== null ? now + game.pending : null;
  const hintTo = typeof hint === 'number' ? hint : null;
  const step = rules.max + 1;
  const adds = choices(rules.max);

  let prompt: string;
  if (pendingTo !== null) {
    prompt = `The computer adds ${game.pending} and says ${pendingTo}…`;
  } else if (preview !== null) {
    prompt = `Click to add ${preview - now} and say ${preview}.`;
  } else if (game.phase === 'setup') {
    prompt = `Click a number to say it: add ${adds} to the total. Or let the computer start.`;
  } else if (game.lastComputerMove !== null) {
    prompt = `The computer added ${game.lastComputerMove} and said ${now}. Your move.`;
  } else {
    prompt = 'Your move.';
  }

  const history = race.said.map((n, i) => `${saidBy(i) === 'human' ? 'you' : 'the computer'} ${n}`);
  const boardText = `Race to ${rules.target}. Each turn adds ${adds}. The total is ${now}.${
    history.length > 0 ? ` Numbers said so far: ${history.join(', ')}.` : ' Nobody has said a number yet.'
  }${reachable.size > 0 ? ` The next player can say ${[...reachable].join(', ')}.` : ''}${
    prefs.showSafe ? ` Safe numbers: ${safeNumbers(rules).filter(n => n > 0).join(', ')}.` : ''}`;
  const { describe, spoken } = useBoardDescription(boardText);
  const boardRef = useBoardNav(describe);

  const cols = trackColumns(rules.target);
  const numbers = Array.from({ length: rules.target }, (_, i) => i + 1);
  const rows = Array.from({ length: Math.ceil(rules.target / cols) }, (_, r) => numbers.slice(r * cols, r * cols + cols));

  function cell(n: number) {
    const index = race.said.indexOf(n);
    const safe = prefs.showSafe && isSafe(rules, n);
    const classes = ['rc-cell'];
    if (safe) classes.push('safe');
    if (n === rules.target) classes.push('goal');
    const safeMark = safe && <span className="rc-safe" aria-hidden="true">★</span>;
    if (index >= 0) {
      const who = saidBy(index);
      classes.push('said', who);
      if (n === now) classes.push('current');
      return (
        <span key={n} className={classes.join(' ')} role="img"
          aria-label={`${n}, said by ${who === 'human' ? 'you' : 'the computer'}${safe ? ', safe number' : ''}`}>
          <span className="rc-num">{n}</span>
          <span className="rc-who">{who === 'human' ? 'You' : 'CPU'}</span>
          {safeMark}
        </span>
      );
    }
    if (reachable.has(n) && game.phase !== 'over') {
      if (n === pendingTo) classes.push('pending');
      else if (n === preview) classes.push('preview');
      if (n === hintTo) classes.push('hint');
      classes.push('open');
      return (
        <button
          key={n}
          type="button"
          className={classes.join(' ')}
          data-row={Math.floor((n - 1) / cols)}
          data-col={(n - 1) % cols}
          aria-disabled={!game.humanToMove}
          aria-label={`Say ${n}: add ${n - now}${safe ? ', safe number' : ''}${n === hintTo ? ', hint' : ''}`}
          onMouseEnter={() => setHover(n)}
          onMouseLeave={() => setHover(null)}
          onFocus={e => keyboardFocus(e.currentTarget) && setHover(n)}
          onBlur={() => setHover(null)}
          onClick={() => game.humanToMove && play(n - now)}
        >
          <span className="rc-num">{n}</span>
          <span className="rc-who">+{n - now}</span>
          {safeMark}
        </button>
      );
    }
    return (
      <span key={n} className={classes.join(' ')} aria-hidden="true">
        <span className="rc-num">{n}</span>
        {safeMark}
      </span>
    );
  }

  const playAgainRef = usePlayAgainFocus(game.phase);

  return (
    <div className="race">
      <header className="game-header">
        <h1>Race to {rules.target}</h1>
        <Scoreboard stats={game.stats} />
      </header>

      <section className="play-setup" aria-label="Choose a race">
        <div className="preset-list">
          {PRESETS.map(p => {
            const active = p.target === rules.target && p.max === rules.max;
            return (
              <button key={p.label} type="button" className={`preset${active ? ' active' : ''}`}
                aria-pressed={active} onClick={() => restart(p)}>
                <span className="preset-rows">{rulesLabel(p)}</span>
                <span className="preset-label">{p.label}</span>
              </button>
            );
          })}
          <button type="button" className="preset" onClick={() => restart(randomRules())}>
            <span className="preset-rows">?, add 1–?</span>
            <span className="preset-label">Random</span>
          </button>
        </div>
        <div className="play-controls rc-size">
          <span className="size-stepper" aria-label="Target">
            <button type="button" className="btn-theme" aria-label="Lower target"
              disabled={rules.target <= MIN_TARGET} onClick={() => restart({ ...rules, target: rules.target - 1 })}>−</button>
            <span className="size-value">Race to {rules.target}</span>
            <button type="button" className="btn-theme" aria-label="Higher target"
              disabled={rules.target >= MAX_TARGET} onClick={() => restart({ ...rules, target: rules.target + 1 })}>+</button>
          </span>
          <span className="size-stepper" aria-label="Biggest step">
            <button type="button" className="btn-theme" aria-label="Smaller biggest step"
              disabled={rules.max <= MIN_MAX} onClick={() => restart({ ...rules, max: rules.max - 1 })}>−</button>
            <span className="size-value">Add 1 to {rules.max}</span>
            <button type="button" className="btn-theme" aria-label="Bigger biggest step"
              disabled={rules.max >= Math.min(MAX_MAX, rules.target - 1)}
              onClick={() => restart({ ...rules, max: rules.max + 1 })}>+</button>
          </span>
        </div>
      </section>

      <div className="play-controls">
        <ComputerGo waiting={game.waiting} onGo={game.computerGo} />
        {game.phase === 'setup' && (
          <>
            <button type="button" className="btn-theme primary" onClick={() => {
              setStarter('computer');
              game.computerFirst();
            }}>
              Computer moves first
            </button>
            <CopyLinkButton values={{ target: rules.target, max: rules.max }} />
          </>
        )}
        {game.phase !== 'over' && (
          <button type="button" className="btn-theme" onClick={showHint} disabled={!game.humanToMove}>
            Hint
          </button>
        )}
        {game.phase !== 'setup' && (
          <button ref={playAgainRef} type="button" className={`btn-theme${game.phase === 'over' ? ' primary' : ''}`}
            onClick={() => restart(rules)}>
            {game.phase === 'over' ? 'Play again' : 'Restart'}
          </button>
        )}
        <span className="toggles">
          <label>
            <input type="checkbox" checked={prefs.showSafe}
              onChange={e => setPrefs({ ...prefs, showSafe: e.target.checked })} />
            Show safe numbers
          </label>
        </span>
      </div>

      {game.phase === 'over' ? (
        <ResultBanner winner={game.winner} win={`You said ${rules.target} first!`}
          loss={`The computer said ${rules.target}. Try again!`} />
      ) : (
        <p className="turn-prompt" role="status">{prompt}</p>
      )}
      {game.phase === 'over' && (() => {
        const next = harder(rules);
        return (
          <NextSteps game="race-to-21" winner={game.winner} helped={game.helpedWin} strategyHref="#strategy"
            harder={next ? { label: `Try a race to ${next.target}, adding 1–${next.max}`, onClick: () => restart(next) } : undefined} />
        );
      })()}
      {hint === 'none' && (
        <p className="hint-note">
          {now} is a safe number, so there is no winning move from here. Add 1 and hope the computer slips.
        </p>
      )}
      {hintTo !== null && (
        <p className="hint-note">
          Hint: add <strong>{hintTo - now}</strong> and say <strong>{hintTo}</strong>, a safe number.
        </p>
      )}

      <BoardDescription id="race-board-text" text={boardText} spoken={spoken} onDescribe={describe} />
      <div className="play-board rc-board-card">
        <p className="rc-total" aria-hidden="true">
          <span className="rc-total-label">Total</span>
          <span className="rc-total-value">{now}</span>
          <span className="rc-total-goal">of {rules.target}</span>
        </p>
        <div ref={boardRef} className="rc-track" role="group" aria-label={`Number track from 1 to ${rules.target}`}
          aria-describedby="race-board-text" data-board
          style={{ '--cols': cols } as React.CSSProperties}>
          {rows.map((row, r) => (
            <div key={r} className="rc-row" role="group" aria-label={`${row[0]} to ${row[row.length - 1]}`}>
              {row.map(cell)}
            </div>
          ))}
        </div>
      </div>

      <section className="rules-card">
        <h2>How to play</h2>
        <ul className="rules">
          <li>The total starts at <strong>0</strong>. On your turn, add <strong>{adds}</strong> and say the new total. Click the number you want to say.</li>
          <li>Whoever says <strong>exactly {rules.target}</strong> wins.</li>
          <li>Change the target and the biggest step above, or try the presets.</li>
        </ul>
      </section>

      <section id="strategy" className="rules-card strategy-card">
        <h2>How to win: work backwards</h2>
        <ul className="rules">
          <li>Start at the end. If you say <strong>{rules.target - step}</strong>, your opponent can only reach {rules.target - step + 1} to {rules.target - 1}, and then you can say {rules.target}. So {rules.target - step} is a <strong>safe number</strong>: say it, and you're sure to win.</li>
          <li>Now treat {rules.target - step} as the new goal. The same reasoning makes {rules.target - 2 * step} safe, and so on down. The safe numbers are <strong>{step} apart</strong>, because whatever your opponent adds, you add the rest to make {step}.</li>
          <li>Turn on <strong>Show safe numbers</strong> to see them all. Every move from a safe number lands on an unsafe one, and from every unsafe number there is a move to a safe one.</li>
          <li>Who should start? If 0 is a safe number, go second. Otherwise go first and grab the smallest safe number.</li>
          <li>This idea, positions where the player to move is sure to lose, is the key to <strong>every game on this site</strong>. Mathematicians call them <strong>P-positions</strong>. Nim is next, where the safe positions are harder to spot.</li>
        </ul>
      </section>
    </div>
  );
}
