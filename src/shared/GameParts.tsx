import { useEffect, useState } from 'react';
import { oddSizes, tally } from './balance';
import { NEXT_GAME, nextStepAttrs } from './links';
import { positionUrl } from './position';
import { getName, scoreLabel, youWon } from './player';
import { NewBadges } from './Badges';

export type Player = 'human' | 'computer';

export interface Stats {
  humanWins: number;
  computerWins: number;
  /** Wins with no Hint and no helper views switched on (missing in scores saved before this existed). */
  cleanWins?: number;
  /** Wins in games where the computer moved first. */
  secondWins?: number;
}

export function Scoreboard({ stats }: { stats: Stats }) {
  const [name] = useState(getName);
  return (
    <div className="scoreboard" aria-live="polite">
      <div className="score">
        <span className="score-label" title={scoreLabel(name)}>{scoreLabel(name)}</span>
        <span className="score-value">{stats.humanWins}</span>
      </div>
      <div className="score">
        <span className="score-label">Computer</span>
        <span className="score-value">{stats.computerWins}</span>
      </div>
    </div>
  );
}

export function ResultBanner({ winner, win, loss }: { winner: Player | null; win: string; loss: string }) {
  const [name] = useState(getName);
  return (
    <div className={`result-banner ${winner === 'human' ? 'win' : 'loss'}`} role="status">
      <strong>{winner === 'human' ? youWon(name) : 'The computer won.'}</strong>
      <span>{winner === 'human' ? win : loss}</span>
    </div>
  );
}

/** Tally marks with matched pairs crossed off, as on the strategy worksheet. */
export function Marks({ count }: { count: number }) {
  const pairs = Math.floor(count / 2);
  return (
    <span className="tally-marks" aria-hidden="true">
      {Array.from({ length: pairs }, (_, i) => (
        <span key={i} className="tally-pair"><i className="mark" /><i className="mark" /></span>
      ))}
      {count % 2 === 1 && <span className="tally-odd"><i className="mark" /></span>}
      {count === 0 && <span className="tally-none">none</span>}
    </span>
  );
}

interface BalanceTallyProps {
  /** One value per row/group (Nim: row sizes; other games: group values). */
  values: number[];
  /** Cluster sizes to list, biggest first. */
  sizes: number[];
  title?: string;
  /** Optional line under the title explaining where the values come from. */
  note?: React.ReactNode;
}

/** The worksheet's tally table: clusters of each size across the board, and the verdict. */
export function BalanceTally({ values, sizes, title = 'Cluster tally', note }: BalanceTallyProps) {
  const counts = tally(values);
  const odd = oddSizes(values);
  const balanced = odd.length === 0;
  return (
    <section className="tally-card" aria-label={title}>
      <h2>{title}</h2>
      {note && <p className="tally-note">{note}</p>}
      <table className="tally-table">
        <thead>
          <tr>
            <th scope="col">Cluster</th>
            <th scope="col">Tally</th>
            <th scope="col">Count</th>
          </tr>
        </thead>
        <tbody>
          {sizes.map(size => {
            const count = counts.get(size) ?? 0;
            const isOdd = count % 2 === 1;
            return (
              <tr key={size} className={isOdd ? 'odd' : 'even'}>
                <th scope="row">
                  <span className={`swatch c${size}`} aria-hidden="true" />
                  {size}'s
                </th>
                <td><Marks count={count} /></td>
                <td>
                  {count} <span className={`parity ${isOdd ? 'odd' : 'even'}`}>{isOdd ? 'Odd' : 'Even'}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className={`verdict ${balanced ? 'balanced' : 'unbalanced'}`}>
        {balanced ? (
          <><strong>Balanced.</strong> Every cluster size is even.</>
        ) : (
          <><strong>Unbalanced.</strong> Odd: {odd.map(s => `${s}'s`).join(', ')}.</>
        )}
      </p>
    </section>
  );
}

/** Small colored chip showing a group's value split into power-of-two clusters. */
export function ValueChips({ value }: { value: number }) {
  if (value === 0) return <span className="value-chip zero">0</span>;
  const parts: number[] = [];
  for (let s = 8; s >= 1; s >>= 1) if (value & s) parts.push(s);
  return (
    <span className="value-chips" aria-label={`value ${value}`}>
      {parts.map(s => (
        <span key={s} className={`value-chip c${s}`}>{s}</span>
      ))}
    </span>
  );
}

/** Two-row table of sizes and their values; sizes on the board are highlighted. */
export function ValueTable({ label, from, max, value, present }: {
  label: string;
  from: number;
  max: number;
  value: (n: number) => number;
  present: Set<number>;
}) {
  const ns = Array.from({ length: max - from + 1 }, (_, i) => from + i);
  return (
    <div className="value-table-wrap">
      <table className="value-table">
        <tbody>
          <tr>
            <th scope="row">{label}</th>
            {ns.map(n => <td key={n} className={present.has(n) ? 'present' : ''}>{n}</td>)}
          </tr>
          <tr>
            <th scope="row">Value</th>
            {ns.map(n => <td key={n} className={present.has(n) ? 'present' : ''}>{value(n)}</td>)}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

interface NextStepsProps {
  /** This game's analytics name, e.g. "nim". */
  game: string;
  winner: Player | null;
  /** After a win: a harder setup to try next. */
  harder?: { label: string; onClick: () => void };
  /** After a loss: where the strategy is explained (e.g. "#strategy"). */
  strategyHref?: string;
  /** The win used Hint or a helper view: suggest trying without. */
  helped?: boolean;
}

/** What to do after a game ends: a harder setup, the strategy, or the next game on the path. */
export function NextSteps({ game, winner, harder, strategyHref, helped }: NextStepsProps) {
  const next = NEXT_GAME[game];
  return (
    <div className="next-steps">
      {winner === 'human' && <NewBadges />}
      {winner === 'human' && helped && (
        <p className="next-challenge">
          That win used help. Next challenge: win with Hint unused and the helper views switched off. It counts
          as a <a href="/progress/">win without help</a>.
        </p>
      )}
      {winner === 'human' && harder && (
        <button type="button" className="btn-theme primary" onClick={harder.onClick} {...nextStepAttrs(game, 'harder')}>
          {harder.label}
        </button>
      )}
      {winner === 'computer' && strategyHref && (
        <a className="btn-theme" href={strategyHref} {...nextStepAttrs(game, 'strategy')}>How to win</a>
      )}
      {next && (
        <span className="next-game">
          <a href={next.href} {...nextStepAttrs(game, 'next-game')}>Try {next.title} →</a>
          <span className="next-game-pitch">{next.pitch}</span>
        </span>
      )}
    </div>
  );
}

/** Copies a link that opens this game at the position on screen (for worksheets and slides). */
export function CopyLinkButton({ values, className = 'btn-theme' }: {
  values: Record<string, string | number>;
  className?: string;
}) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const url = positionUrl(values);

  useEffect(() => {
    if (state !== 'copied') return;
    const timer = window.setTimeout(() => setState('idle'), 2000);
    return () => window.clearTimeout(timer);
  }, [state]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setState('copied');
    } catch {
      setState('failed');
    }
  }

  return (
    <span className="copy-link">
      <button type="button" className={className} onClick={copy}
        title="Copy a link that opens this game at this starting position"
        data-umami-event="copy-position-link">
        {state === 'copied' ? 'Link copied!' : 'Copy link to this setup'}
      </button>
      {state === 'failed' && (
        <input className="copy-link-url" readOnly value={url} aria-label="Link to this setup"
          onFocus={e => e.target.select()} />
      )}
    </span>
  );
}

/**
 * The board in words, for screen readers: a hidden summary the board points to
 * with aria-describedby, a "Describe board" button that appears when tabbed to,
 * and a live region that speaks the summary on request.
 */
export function BoardDescription({ id, text, spoken, onDescribe }: {
  id: string;
  text: string;
  spoken: string;
  onDescribe: () => void;
}) {
  return (
    <div className="board-description">
      <p id={id} className="visually-hidden">{text}</p>
      <button type="button" className="btn-theme describe-board" onClick={onDescribe}
        aria-keyshortcuts="D">
        Describe board
      </button>
      <p className="visually-hidden" aria-live="polite">{spoken}</p>
    </div>
  );
}

/**
 * With the "wait for me" setting, the computer shows its chosen move and waits:
 * this button (or the C key) lets it play.
 */
export function ComputerGo({ waiting, onGo }: { waiting: boolean; onGo: () => void }) {
  useEffect(() => {
    if (!waiting) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'c' && e.key !== 'C') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      e.preventDefault();
      onGo();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [waiting, onGo]);
  if (!waiting) return null;
  return (
    <button type="button" className="btn-theme primary computer-go" onClick={onGo} aria-keyshortcuts="C">
      Let the computer move <span className="key-hint" aria-hidden="true">(C)</span>
    </button>
  );
}
