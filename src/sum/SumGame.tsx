import { useState } from 'react';
import { CopyLinkButton, NextSteps, ResultBanner, Scoreboard, ValueChips, ComputerGo } from '../shared/GameParts';
import { usePlayAgainFocus } from '../shared/usePlayAgainFocus';
import { useFocusRescue } from '../shared/useFocusRescue';
import { load, save } from '../shared/storage';
import { useTurnGame } from '../shared/useTurnGame';
import { GAMES, HOW, build, defaultSetup, gameInfo, isGameId, pieces, setupLabel } from './components';
import { TOURNAMENT, decode, encode, sanitize } from './setups';
import type { CompMove, GameId, Setup } from './components';
import {
  MAX_PARTS, MIN_PARTS, applySum, canReachTarget, computerSumMove, describeSumMove, isSumOver, nimbers,
  partName, targets, total, winningSumMoves,
} from './logic';
import type { SumMove, SumState } from './logic';
import { PartBoard } from './boards';

const PREFS_KEY = 'sumPrefs';

interface Prefs {
  setups: Setup[];
  showTracker: boolean;
}

const DEFAULT: Prefs = { setups: [defaultSetup('kayles'), defaultSetup('chomp')], showTracker: true };

function linked(p: Prefs): Prefs {
  try {
    const param = new URLSearchParams(window.location.search).get('games');
    if (!param) return p;
    const setups = param.split(',').map(decode).filter((s): s is Setup => s !== null).slice(0, MAX_PARTS);
    return setups.length >= MIN_PARTS ? { ...p, setups } : p;
  } catch {
    return p;
  }
}

function loadPrefs(): Prefs {
  const saved = load<Prefs>(PREFS_KEY, DEFAULT);
  const setups = Array.isArray(saved.setups)
    ? saved.setups.filter(s => s && isGameId(s.game)).map(sanitize).slice(0, MAX_PARTS)
    : [];
  return linked({
    setups: setups.length >= MIN_PARTS ? setups : DEFAULT.setups,
    showTracker: saved.showTracker !== false,
  });
}

const newState = (setups: Setup[]): SumState => setups.map(s => build(s));

/** A computer move with its words, written before it changes the board. */
type Described = SumMove & { text?: string };

function describedComputerMove(s: SumState): Described | null {
  const m = computerSumMove(s);
  return m && { ...m, text: describeSumMove(s, m) };
}

const xor = (vs: number[]) => vs.join(' ⊕ ');

// ---- Page -----------------------------------------------------

export default function SumGame() {
  const [prefs, setPrefsState] = useState<Prefs>(loadPrefs);
  const setPrefs = (p: Prefs) => {
    setPrefsState(p);
    save(PREFS_KEY, p);
  };

  const game = useTurnGame<SumState, Described>({
    initial: newState(prefs.setups),
    apply: applySum,
    isOver: isSumOver,
    computerMove: describedComputerMove,
    statsKey: 'sumStats',
    game: 'sum',
    describeStart: s => s.map(c => c.game).join(' + '),
    helpersOn: prefs.showTracker,
  });
  const state = game.state;
  const [hint, setHint] = useState<SumMove | 'zero' | null>(null);

  function restart(setups: Setup[]) {
    setPrefs({ ...prefs, setups });
    setHint(null);
    game.reset(newState(setups));
  }

  function changeSetup(i: number, s: Setup) {
    restart(prefs.setups.map((old, j) => (j === i ? sanitize(s) : old)));
  }

  function play(part: number, move: CompMove) {
    setHint(null);
    game.playHuman({ part, move });
  }

  function showHint() {
    game.markHint();
    const wins = winningSumMoves(state);
    setHint(wins.length > 0 ? wins[0] : 'zero');
  }

  function randomPair() {
    const pick = () => GAMES[Math.floor(Math.random() * GAMES.length)].id;
    restart([defaultSetup(pick()), defaultSetup(pick())]);
  }

  const values = nimbers(state);
  const sum = total(state);
  const goal = targets(state);
  const hintMove = hint && hint !== 'zero' ? hint : null;
  const playAgainRef = usePlayAgainFocus(game.phase);

  let prompt: string;
  if (game.pending) prompt = `The computer will ${game.pending.text}…`;
  else if (game.phase === 'setup') prompt = 'Make a move in any one game, or let the computer start.';
  else if (game.lastComputerMove) prompt = `The computer chose to ${game.lastComputerMove.text}. Your move.`;
  else prompt = 'Your move: play in any one game.';

  const partsRef = useFocusRescue();

  return (
    <div className="sum-game">
      <header className="game-header">
        <h1>Game Sums</h1>
        <Scoreboard stats={game.stats} />
      </header>
      <p className="sum-intro">
        Put games side by side. On your turn, move in <strong>exactly one</strong> of them. Whoever makes
        the <strong>last move overall</strong> wins. Each game has a nimber, and the nimber of the whole sum is
        their <strong>Nim sum</strong> (⊕).
      </p>

      {game.phase === 'setup' && (
        <section className="play-setup sum-setup" aria-label="Choose the games">
          <div className="preset-list" role="group" aria-label="Grand Tournament boards">
            {TOURNAMENT.map(t => (
              <button key={t.label} type="button" className="preset" onClick={() => restart(t.setups)}>
                <span className="preset-rows">{t.label}</span>
                <span className="preset-label">Grand Tournament</span>
              </button>
            ))}
            <button type="button" className="preset" onClick={randomPair}>
              <span className="preset-rows">Random pair</span>
              <span className="preset-label">Any two games</span>
            </button>
          </div>
          <div className="sum-slots">
            {prefs.setups.map((s, i) => {
              const info = gameInfo(s.game);
              return (
                <fieldset key={i} className="sum-slot">
                  <legend>{partName(i)}</legend>
                  <label className="sum-pick">
                    <span className="visually-hidden">{partName(i)} game</span>
                    <select value={s.game} onChange={e => changeSetup(i, defaultSetup(e.target.value as GameId))}>
                      {GAMES.map(g => <option key={g.id} value={g.id}>{g.title}</option>)}
                    </select>
                  </label>
                  {(['a', 'b'] as const).map(k => {
                    const spec = info[k];
                    if (!spec) return null;
                    const n = s[k];
                    const unit = n === 1 ? spec.one : spec.many;
                    return (
                      <span key={k} className="size-stepper" role="group" aria-label={`${partName(i)}: ${spec.many}`}>
                        <button type="button" className="btn-theme" aria-label={`${partName(i)}: fewer ${spec.many}`}
                          disabled={n <= spec.min} onClick={() => changeSetup(i, { ...s, shape: undefined, [k]: n - 1 })}>−</button>
                        <span className="size-value">{n} {unit}</span>
                        <button type="button" className="btn-theme" aria-label={`${partName(i)}: more ${spec.many}`}
                          disabled={n >= spec.max} onClick={() => changeSetup(i, { ...s, shape: undefined, [k]: n + 1 })}>+</button>
                      </span>
                    );
                  })}
                  {prefs.setups.length > MIN_PARTS && (
                    <button type="button" className="btn-theme sum-remove"
                      onClick={() => restart(prefs.setups.filter((_, j) => j !== i))}>
                      Remove<span className="visually-hidden"> {partName(i)}</span>
                    </button>
                  )}
                </fieldset>
              );
            })}
            {prefs.setups.length < MAX_PARTS && (
              <button type="button" className="btn-theme sum-add"
                onClick={() => restart([...prefs.setups, defaultSetup('nim')])}>
                + Add a game
              </button>
            )}
          </div>
        </section>
      )}

      <div className="play-controls">
        <ComputerGo waiting={game.waiting} onGo={game.computerGo} />
        {game.phase === 'setup' && (
          <>
            <button type="button" className="btn-theme primary" onClick={game.computerFirst}>
              Computer moves first
            </button>
            <CopyLinkButton values={{ games: prefs.setups.map(encode).join(',') }} />
          </>
        )}
        {game.phase !== 'over' && (
          <button type="button" className="btn-theme" onClick={showHint} disabled={!game.humanToMove}>
            Hint
          </button>
        )}
        {game.phase !== 'setup' && (
          <button ref={playAgainRef} type="button" className={`btn-theme${game.phase === 'over' ? ' primary' : ''}`}
            onClick={() => restart(prefs.setups)}>
            {game.phase === 'over' ? 'Play again' : 'Restart'}
          </button>
        )}
        <span className="toggles">
          <label>
            <input type="checkbox" checked={prefs.showTracker}
              onChange={e => setPrefs({ ...prefs, showTracker: e.target.checked })} />
            Show nimber tracker
          </label>
        </span>
      </div>

      {game.phase === 'over' ? (
        <ResultBanner winner={game.winner} win="You made the last move overall."
          loss="It made the last move. Try handing it a Nim sum of 0!" />
      ) : (
        <p className="turn-prompt" role="status">{prompt}</p>
      )}
      {game.phase === 'over' && (
        <NextSteps game="sum" winner={game.winner} helped={game.helpedWin} strategyHref="#strategy" />
      )}
      {hint === 'zero' && (
        <p className="hint-note">
          The Nim sum is <strong>0</strong> (a P-position), so no move wins right now. Make a small move and
          wait for a chance to bring it back to 0.
        </p>
      )}
      {hintMove && (
        <p className="hint-note">
          Hint: <strong>{describeSumMove(state, hintMove)}</strong> (glowing). That changes its nimber from{' '}
          {values[hintMove.part]} to {goal[hintMove.part]}, so the Nim sum becomes 0.
        </p>
      )}

      <div className={`play-layout${prefs.showTracker ? '' : ' no-tally'}`}>
        <div ref={partsRef} className="sum-parts">
          {state.map((c, i) => (
            <section key={i} className={`sum-part play-board ${c.game === 'silver' ? 'silver' : ''}${c.game === 'wythoff' ? 'wythoff' : ''}`}
              aria-labelledby={`sum-part-${i}`}>
              <h2 id={`sum-part-${i}`} className="sum-part-title">
                <span className="sum-part-name">{partName(i)}</span> {setupLabel(prefs.setups[i])}
              </h2>
              <p className="sum-how">{HOW[c.game]}</p>
              <PartBoard comp={c} name={partName(i)} id={`sum-part-${i}-board`}
                interactive={game.humanToMove}
                pending={game.pending?.part === i ? game.pending.move : null}
                hint={hintMove?.part === i ? hintMove.move : null}
                onPlay={m => play(i, m)} />
            </section>
          ))}
        </div>
        {prefs.showTracker && (
          <section className="tally-card sum-tracker" aria-label="Nimber tracker">
            <h2>Nimber tracker</h2>
            <p className="tally-note">Each game plays like a Nim pile the size of its nimber (its Grundy value).</p>
            <table className="sum-table">
              <thead>
                <tr>
                  <th scope="col">Game</th>
                  <th scope="col">Nimber</th>
                  {sum !== 0 && <th scope="col">Needs</th>}
                </tr>
              </thead>
              <tbody>
                {state.map((c, i) => {
                  const parts = pieces(c);
                  return (
                    <tr key={i}>
                      <th scope="row">
                        {partName(i)}
                        <span className="sum-table-sub">{gameInfo(c.game).title}</span>
                        {parts && parts.length > 0 && (
                          <span className="sum-table-sub">
                            {parts.map(p => p.label).join(', ')}: {xor(parts.map(p => p.value))}
                          </span>
                        )}
                      </th>
                      <td><span className="sum-value">{values[i]}</span> <ValueChips value={values[i]} /></td>
                      {sum !== 0 && (
                        <td className={canReachTarget(state, i) ? 'reach' : 'no-reach'}>
                          {goal[i]}
                          <span className="sum-table-sub">{canReachTarget(state, i) ? 'reachable' : 'not reachable'}</span>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="sum-total">
              Nim sum: {xor(values)} = <strong>{sum}</strong>
            </p>
            <p className={`verdict ${sum === 0 ? 'balanced' : 'unbalanced'}`}>
              {sum === 0 ? (
                <><strong>P-position.</strong> The Nim sum is 0: whoever moves now loses with best play.</>
              ) : (
                <><strong>N-position.</strong> The Nim sum is {sum}: the player to move can win by changing one
                  game from v to v ⊕ {sum} ("Needs").</>
              )}
            </p>
          </section>
        )}
      </div>

      <section className="rules-card">
        <h2>How to play</h2>
        <ul className="rules">
          <li>Choose two games (or up to four). They are played <strong>side by side</strong>.</li>
          <li>On your turn, make one move in <strong>any one</strong> of the games, following that game's own rules.</li>
          <li>A finished game just sits there. Whoever makes the <strong>last move overall wins</strong>.</li>
        </ul>
      </section>

      <section id="strategy" className="rules-card strategy-card">
        <h2>The Recipe</h2>
        <ol className="rules">
          <li>Find each game's value: its <strong>nimber</strong>, worked out with the mex rule.</li>
          <li><strong>Nim-add</strong> them: break each into powers of two and cancel matching pairs (binary XOR). For example 5 ⊕ 3 = (4 + 1) ⊕ (2 + 1) = 4 + 2 = 6.</li>
          <li>If the total is <strong>0</strong>, you are in trouble (a P-position). Otherwise find one game whose value v can be changed to <strong>v ⊕ total</strong>. That move makes the total 0.</li>
        </ol>
        <p>
          This is the Sprague–Grundy theorem: any impartial game plays exactly like a Nim pile the size of its
          nimber, so a sum of games is just Nim. Turn off the tracker and try doing the arithmetic yourself, or
          load a Grand Tournament board from the <em>Mex &amp; Nimbers</em> worksheet.
        </p>
        <p className="sum-links">
          Play each game on its own:{' '}
          {GAMES.map((g, i) => (
            <span key={g.id}>{i > 0 && ' · '}<a href={g.href}>{g.title}</a></span>
          ))}
        </p>
      </section>
    </div>
  );
}

