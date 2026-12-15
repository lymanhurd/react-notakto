import { useEffect, useMemo, useState } from 'react';
import { currentStreak, dateKey, dayResult, recordReveal, recordTry } from '../../daily/logic';
import type { DailyRecord } from '../../daily/logic';
import { save } from '../../shared/storage';
import { track } from '../../shared/analytics';
import { getName } from '../../shared/player';
import { NewBadges } from '../../shared/Badges';
import { output, patternLabel, PATTERNS } from '../cellular-automata/logic';
import { stateName } from '../turing-machines/logic';
import type { Config, Machine } from '../turing-machines/logic';
import {
  answerOf, caClassRows, caRuleRows, CKIND_INFO, collatzPath, COMPUTING_DAILY_KEY, cPuzzleFor, isCorrect,
  loadComputingDaily, machineCode, ROMAN,
} from './logic';
import type { CaClassPuzzle, CaRulePuzzle, CollatzPuzzle, CPuzzle, TagPuzzle, TmPuzzle } from './logic';

const longDate = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
};

const fmt = (n: number) => n.toLocaleString('en-US');

// ---- Pictures of a cellular automaton --------------------------------------------------------

/** The live cells of some rows as one SVG path: one rectangle per run of live cells. */
function cellsPath(rows: Uint8Array[]): string {
  const parts: string[] = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (!row[x]) continue;
      let end = x;
      while (end + 1 < row.length && row[end + 1]) end++;
      parts.push(`M${x} ${y}h${end - x + 1}v1h${-(end - x + 1)}z`);
      x = end;
    }
  });
  return parts.join('');
}

/** "3 off, 2 on, 7 off": a row in words, run by run. */
function runsText(row: Uint8Array): string {
  const runs: string[] = [];
  for (let x = 0; x < row.length;) {
    let end = x;
    while (end + 1 < row.length && row[end + 1] === row[x]) end++;
    runs.push(`${end - x + 1} ${row[x] ? 'on' : 'off'}`);
    x = end + 1;
  }
  return runs.join(', ');
}

const CaPicture = ({ rows, grid, label }: { rows: Uint8Array[]; grid?: boolean; label: string }) => {
  const width = rows[0].length;
  const height = rows.length;
  const lines = useMemo(() => {
    if (!grid) return '';
    const v = Array.from({ length: width + 1 }, (_, x) => `M${x} 0V${height}`);
    const h = Array.from({ length: height + 1 }, (_, y) => `M0 ${y}H${width}`);
    return [...v, ...h].join('');
  }, [grid, width, height]);
  return (
    <svg className={`cd-picture${grid ? ' cd-grid' : ''}`} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}
      preserveAspectRatio="xMidYMid meet" shapeRendering="crispEdges">
      <rect className="cd-paper" width={width} height={height} />
      <path className="cd-ink" d={cellsPath(rows)} />
      {grid && <path className="cd-lines" d={lines} />}
    </svg>
  );
};

// ---- The question for each kind -------------------------------------------------------------

const CLASS_HINTS: Record<1 | 2 | 3 | 4, string> = {
  1: 'Dies out: every cell ends up the same.',
  2: 'Settles into stripes or a simple repeating pattern.',
  3: 'Stays random-looking: chaos.',
  4: 'Structures that move, meet and interact.',
};

function Question({ puzzle }: { puzzle: CPuzzle }) {
  switch (puzzle.kind) {
    case 'ca-class':
      return <p className="daily-rules">Here is an elementary cellular automaton, run from a random row of {puzzle.width} cells
        (the edges wrap around), one row per step down the page. <strong>Which of Wolfram's four classes is it in?</strong></p>;
    case 'ca-rule':
      return <p className="daily-rules">Each row comes from the row above it: a cell's new value depends on itself and its two
        neighbors (the edges wrap around). <strong>Which rule made this picture?</strong> Set what each of the eight
        neighborhoods becomes, then check your rule.</p>;
    case 'collatz': {
      const rule = 'Halve an even number; triple an odd number and add 1.';
      if (puzzle.question === 'steps') {
        return <p className="daily-rules">{rule} <strong>How many steps does {puzzle.starts[0]} take to reach 1?</strong> (From
          there it would just go round the loop 1, 4, 2, 1.)</p>;
      }
      if (puzzle.question === 'peak') {
        return <p className="daily-rules">{rule} <strong>Starting from {puzzle.starts[0]}, what is the highest number the path
          reaches</strong> on its way down to 1?</p>;
      }
      return <p className="daily-rules">{rule} <strong>Which of these numbers takes the most steps to reach 1?</strong></p>;
    }
    case 'tag':
      return <p className="daily-rules">A 2-tag system: each step, look at the first symbol, cross off the first two symbols,
        and add that first symbol's word to the end. A word with fewer than 2 symbols halts.{' '}
        <strong>{puzzle.question === 'halt'
          ? `Starting from ${puzzle.word}, how many steps until it halts?`
          : `Starting from ${puzzle.word}, the words eventually repeat. How many steps long is the loop?`}</strong></p>;
    case 'tm':
      return <p className="daily-rules">This Turing machine starts in state A on a tape of all 0s. Each step it reads the cell
        under its head, writes, moves one cell, and changes state; it stops on a rule that goes to Z (halt), and that
        last move counts as a step.{' '}
        <strong>{puzzle.question === 'steps'
          ? 'How many steps does it take to halt?'
          : 'How many 1s are on the tape when it halts?'}</strong></p>;
  }
}

const TagRules = ({ puzzle }: { puzzle: TagPuzzle }) => (
  <table className="cd-table">
    <caption>The rules</caption>
    <thead><tr><th scope="col">First symbol</th><th scope="col">Add to the end</th></tr></thead>
    <tbody>
      {puzzle.rules.map(([s, p]) => (
        <tr key={s}><th scope="row" className="cd-mono">{s}</th><td className="cd-mono">{p}</td></tr>
      ))}
    </tbody>
  </table>
);

const ruleText = (m: Machine, state: number, read: 0 | 1) => {
  const r = m.rules[(state - 1) * 2 + read];
  return `write ${r.write}, move ${r.move === 'R' ? 'right' : 'left'}, ${r.next === 0 ? 'halt (Z)' : `go to ${stateName(r.next)}`}`;
};

const TmRules = ({ machine }: { machine: Machine }) => (
  <table className="cd-table">
    <caption>The rule table</caption>
    <thead><tr><th scope="col">State</th><th scope="col">Reading 0</th><th scope="col">Reading 1</th></tr></thead>
    <tbody>
      {Array.from({ length: machine.states }, (_, i) => i + 1).map(s => (
        <tr key={s}>
          <th scope="row">{stateName(s)}</th>
          <td>{ruleText(machine, s, 0)}</td>
          <td>{ruleText(machine, s, 1)}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

/** The tape around the 1s, with the head's cell in brackets: "0 1 [1] 0". */
function tapeText(c: Config, from: number, to: number): string {
  const cells: string[] = [];
  for (let p = from; p <= to; p++) {
    const bit = p >= c.lo && p < c.lo + c.tape.length && c.tape[p - c.lo] === '1' ? '1' : '0';
    cells.push(p === c.pos ? `[${bit}]` : bit);
  }
  return cells.join(' ');
}

// ---- The worked answer, shown once solved or revealed ---------------------------------------

function Worked({ puzzle }: { puzzle: CPuzzle }) {
  switch (puzzle.kind) {
    case 'ca-class':
      return <p>This was <strong>Rule {puzzle.rule}</strong>, in <strong>class {ROMAN[puzzle.answer]}</strong>: {CLASS_HINTS[puzzle.answer].toLowerCase()}</p>;
    case 'ca-rule':
      return (
        <>
          <p>This was <strong>Rule {puzzle.rule}</strong>: in binary {puzzle.rule.toString(2).padStart(8, '0')}, one digit for
            each neighborhood from 111 down to 000.</p>
          <ul className="cd-patterns-list">
            {PATTERNS.map(p => <li key={p} className="cd-mono">{patternLabel(p)} → {output(puzzle.rule, p)}</li>)}
          </ul>
        </>
      );
    case 'collatz': {
      if (puzzle.question === 'longest') {
        return (
          <ul>
            {puzzle.starts.map(n => (
              <li key={n}><strong>{n}</strong> takes {collatzPath(n).length - 1} steps{n === puzzle.answer ? ' (the most)' : ''}.</li>
            ))}
          </ul>
        );
      }
      const path = collatzPath(puzzle.starts[0]);
      return (
        <>
          <p>The path, {path.length - 1} steps{puzzle.question === 'peak' ? `, peaking at ${fmt(puzzle.answer)}` : ''}:</p>
          <p className="cd-mono cd-path">{path.join(' → ')}</p>
        </>
      );
    }
    case 'tag':
      return (
        <>
          <p>{puzzle.question === 'halt'
            ? `It halts after ${puzzle.answer} steps.`
            : `The word at step ${puzzle.cycleStart! + puzzle.answer} is the word from step ${puzzle.cycleStart}, so the loop is ${puzzle.answer} steps long.`}</p>
          <ol className="cd-trace cd-mono" start={0}>
            {puzzle.words.map((w, i) => (
              <li key={i}>
                {w || '(empty)'}
                {puzzle.question === 'cycle' && (i === puzzle.cycleStart || i === puzzle.words.length - 1) && (
                  <span className="cd-mark"> ← repeats</span>
                )}
              </li>
            ))}
          </ol>
        </>
      );
    case 'tm': {
      const last = puzzle.trace[puzzle.trace.length - 1];
      const from = Math.min(...puzzle.trace.map(c => c.lo));
      const to = Math.max(...puzzle.trace.map(c => c.lo + c.tape.length - 1));
      return (
        <>
          <p>It halts after <strong>{puzzle.trace.length - 1} steps</strong>, leaving <strong>{last.ones} 1s</strong>. Each line
            shows the tape with the head's cell in brackets, and the state.</p>
          <ol className="cd-trace cd-mono" start={0}>
            {puzzle.trace.map((c, i) => (
              <li key={i}>{tapeText(c, from, to)}  {c.state === 0 ? 'Z (halted)' : stateName(c.state)}</li>
            ))}
          </ol>
        </>
      );
    }
  }
}

/** A link that opens the same puzzle in its lesson. */
function lessonLink(puzzle: CPuzzle): string {
  const base = CKIND_INFO[puzzle.kind].href;
  switch (puzzle.kind) {
    case 'ca-class':
      return `${base}?rule=${puzzle.rule}&start=random&seed=${puzzle.seed}&cells=${puzzle.width}`;
    case 'ca-rule':
      return `${base}?rule=${puzzle.rule}`;
    case 'collatz':
      return `${base}?n=${puzzle.question === 'longest' ? puzzle.answer : puzzle.starts[0]}`;
    case 'tag':
      return `${base}?${new URLSearchParams({ m: '2', rules: puzzle.rules.map(([s, p]) => `${s}:${p}`).join(','), word: puzzle.word })}`;
    case 'tm':
      return `${base}?machine=${machineCode(puzzle.machine)}`;
  }
}

// ---- Answer controls -------------------------------------------------------------------------

function NumberAnswer({ label, done, onAnswer }: { label: string; done: boolean; onAnswer: (n: number) => void }) {
  const [draft, setDraft] = useState('');
  return (
    <form className="cd-answer" onSubmit={e => {
      e.preventDefault();
      const n = Number(draft.trim());
      if (draft.trim() !== '' && Number.isInteger(n)) onAnswer(n);
    }}>
      <label htmlFor="cd-number">{label}</label>
      <input id="cd-number" type="text" inputMode="numeric" pattern="-?[0-9]*" autoComplete="off" value={draft}
        onChange={e => setDraft(e.target.value.replace(/[^0-9-]/g, ''))} readOnly={done} />
      <button type="submit" className="btn-theme primary" disabled={done}>Check</button>
    </form>
  );
}

function ChoiceAnswer({ choices, tried, done, onAnswer, label }: {
  choices: { value: number; label: string; note?: string }[]; tried: number[]; done: boolean;
  onAnswer: (n: number) => void; label: string;
}) {
  return (
    <div className="cd-choices" role="group" aria-label={label}>
      {choices.map(c => {
        const off = done || tried.includes(c.value);
        return (
          <button key={c.value} type="button" className={`cd-choice${tried.includes(c.value) ? ' tried' : ''}`}
            aria-disabled={off} onClick={() => !off && onAnswer(c.value)}>
            <strong>{c.label}</strong>
            {c.note && <span>{c.note}</span>}
            {tried.includes(c.value) && <span className="visually-hidden"> (not this one)</span>}
          </button>
        );
      })}
    </div>
  );
}

function RuleAnswer({ done, onAnswer }: { done: boolean; onAnswer: (n: number) => void }) {
  const [rule, setRule] = useState(0);
  return (
    <div className="cd-rule-answer">
      <div className="cd-patterns" role="group" aria-label="What each neighborhood becomes">
        {PATTERNS.map(p => {
          const on = output(rule, p) === 1;
          const cells = patternLabel(p).split('').map(b => (b === '1' ? 'on' : 'off')).join(' ');
          return (
            <button key={p} type="button" className={`cd-pattern${on ? ' on' : ''}`} aria-pressed={on} aria-disabled={done}
              aria-label={`Neighborhood ${patternLabel(p)} (${cells}) becomes on`}
              onClick={() => !done && setRule(r => r ^ (1 << p))}>
              <span className="cd-label cd-mono" aria-hidden="true">{patternLabel(p)}</span>
              <span className="cd-triple" aria-hidden="true">
                {[4, 2, 1].map(bit => <span key={bit} className={`cd-cell${p & bit ? ' on' : ''}`} />)}
              </span>
              <span className={`cd-cell cd-result${on ? ' on' : ''}`} aria-hidden="true" />
              <span className="cd-bit" aria-hidden="true">{on ? 1 : 0}</span>
            </button>
          );
        })}
      </div>
      <div className="cd-answer">
        <span>Your rule: <strong className="cd-mono">{rule.toString(2).padStart(8, '0')}</strong> = <strong>Rule {rule}</strong></span>
        <button type="button" className="btn-theme primary" disabled={done} onClick={() => onAnswer(rule)}>Check Rule {rule}</button>
      </div>
    </div>
  );
}

function Answer({ puzzle, done, tried, onAnswer }: { puzzle: CPuzzle; done: boolean; tried: number[]; onAnswer: (n: number) => void }) {
  switch (puzzle.kind) {
    case 'ca-class':
      return <ChoiceAnswer label="Wolfram class" done={done} tried={tried} onAnswer={onAnswer}
        choices={([1, 2, 3, 4] as const).map(c => ({ value: c, label: `Class ${ROMAN[c]}`, note: CLASS_HINTS[c] }))} />;
    case 'ca-rule':
      return <RuleAnswer done={done} onAnswer={onAnswer} />;
    case 'collatz':
      return puzzle.question === 'longest'
        ? <ChoiceAnswer label="Starting numbers" done={done} tried={tried} onAnswer={onAnswer}
            choices={puzzle.starts.map(n => ({ value: n, label: String(n) }))} />
        : <NumberAnswer done={done} onAnswer={onAnswer}
            label={puzzle.question === 'steps' ? 'Steps to reach 1' : 'Highest number reached'} />;
    case 'tag':
      return <NumberAnswer done={done} onAnswer={onAnswer} label={puzzle.question === 'halt' ? 'Steps until it halts' : 'Steps in the loop'} />;
    case 'tm':
      return <NumberAnswer done={done} onAnswer={onAnswer} label={puzzle.question === 'steps' ? 'Steps until it halts' : '1s on the tape'} />;
  }
}

/** What the puzzle shows: a picture (with its text version), rules, or a machine. */
function Exhibit({ puzzle }: { puzzle: CPuzzle }) {
  if (puzzle.kind === 'ca-class' || puzzle.kind === 'ca-rule') {
    const rows = puzzle.kind === 'ca-class' ? caClassRows(puzzle as CaClassPuzzle) : caRuleRows(puzzle as CaRulePuzzle);
    const small = puzzle.kind === 'ca-rule';
    const label = `Picture of the cellular automaton: ${rows.length} rows of ${rows[0].length} cells, the first row at the top. A text version follows.`;
    return (
      <div className="cd-exhibit">
        <CaPicture rows={rows} grid={small} label={label} />
        <details className="cd-text-version" open={small}>
          <summary>The picture as text</summary>
          {small ? (
            <ol className="cd-rows cd-mono">
              {rows.map((row, i) => <li key={i}>{Array.from(row).join('')}</li>)}
            </ol>
          ) : (
            <ol className="cd-rows">
              {rows.map((row, i) => <li key={i}>{runsText(row)}</li>)}
            </ol>
          )}
          <p className="daily-note">{small ? 'Each row reads left to right: 1 is on (dark), 0 is off.' : 'Each row, left to right, as runs of off (light) and on (dark) cells.'}</p>
        </details>
      </div>
    );
  }
  if (puzzle.kind === 'tag') return <div className="cd-exhibit"><TagRules puzzle={puzzle as TagPuzzle} /><p>Start word: <strong className="cd-mono">{puzzle.word}</strong></p></div>;
  if (puzzle.kind === 'tm') return <div className="cd-exhibit"><TmRules machine={(puzzle as TmPuzzle).machine} /></div>;
  const c = puzzle as CollatzPuzzle;
  return c.question === 'longest' ? null : <div className="cd-exhibit"><p className="cd-big">{c.starts[0]}</p></div>;
}

// ---- The page --------------------------------------------------------------------------------

export default function ComputingDaily() {
  const [today] = useState(() => dateKey());
  const [puzzle] = useState(() => cPuzzleFor(today));
  const [record, setRecord] = useState<DailyRecord>(loadComputingDaily);
  const [name] = useState(getName);
  const [tried, setTried] = useState<number[]>([]);
  const [miss, setMiss] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => save(COMPUTING_DAILY_KEY, record), [record]);
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(t);
  }, [copied]);

  const info = CKIND_INFO[puzzle.kind];
  const day = dayResult(record, today);
  const streak = currentStreak(record, today);
  const done = day.solved || day.revealed;

  function answer(n: number) {
    if (done) return;
    const correct = isCorrect(puzzle, n);
    setRecord(r => recordTry(r, today, correct));
    if (correct) {
      setMiss(null);
      track('cdaily-solved', { kind: puzzle.kind, tries: day.tries + 1 });
    } else {
      setTried(t => (t.includes(n) ? t : [...t, n]));
      setMiss(n);
    }
  }

  function reveal() {
    setRecord(r => recordReveal(r, today));
    setMiss(null);
    track('cdaily-revealed', { kind: puzzle.kind, tries: day.tries });
  }

  const shownAnswer = puzzle.kind === 'ca-class' ? `class ${ROMAN[puzzle.answer]}`
    : puzzle.kind === 'ca-rule' ? `Rule ${puzzle.rule}` : fmt(answerOf(puzzle));
  const missText = miss === null ? '' : puzzle.kind === 'ca-class' ? `Not class ${ROMAN[miss]}.`
    : puzzle.kind === 'ca-rule' ? `Not Rule ${miss}. Compare each neighborhood with the cell below it.` : `${fmt(miss)} isn't it.`;

  const shareText = [
    `Computing in the Small · Puzzle of the Day #${puzzle.number} (${info.title})`,
    day.solved
      ? `Solved in ${day.tries} ${day.tries === 1 ? 'try' : 'tries'} · ${streak}-day streak`
      : 'Not solved today',
    `${window.location.origin}/computing/daily/`,
  ].join('\n');

  async function share() {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
    } catch {
      // Copying can be blocked; nothing else to do.
    }
  }

  return (
    <main id="main" className="daily computing-daily">
      <header className="daily-header">
        <div>
          <p className="eyebrow">Puzzle of the Day #{puzzle.number}</p>
          <h1>{info.title}</h1>
          <p className="daily-date">{longDate(today)} · from <a href={info.href}>{info.lesson}</a></p>
        </div>
        <div className="daily-streak" aria-label="Streak">
          <div className="score">
            <span className="score-label">Streak</span>
            <span className="score-value">{streak}</span>
          </div>
          <div className="score">
            <span className="score-label">Best</span>
            <span className="score-value">{record.best}</span>
          </div>
        </div>
      </header>

      <Question puzzle={puzzle} />
      <Exhibit puzzle={puzzle} />

      {day.solved ? (
        <>
          <div className="result-banner win" role="status">
            <strong>Solved{name ? `, ${name}` : ''}!</strong>
            <span>
              {day.tries === 1 ? 'First try!' : `In ${day.tries} tries.`}{' '}
              {streak > 1 ? `That's a ${streak}-day streak.` : 'Your streak has started.'} Come back tomorrow for #{puzzle.number + 1}.
            </span>
          </div>
          <NewBadges />
        </>
      ) : day.revealed ? (
        <div className="result-banner loss" role="status">
          <strong>Answer shown: {shownAnswer}.</strong>
          <span>Today won't count toward your streak; come back tomorrow for #{puzzle.number + 1}.</span>
        </div>
      ) : (
        <p className="turn-prompt cd-feedback" role="status">
          {miss !== null ? `${missText} Try again.` : day.tries > 0 ? `Try ${day.tries + 1}.` : ''}
        </p>
      )}

      <Answer puzzle={puzzle} done={done} tried={tried} onAnswer={answer} />

      {done && (
        <section className="cd-worked" aria-labelledby="cd-worked-heading">
          <h2 id="cd-worked-heading">How it works out</h2>
          <Worked puzzle={puzzle} />
          <p><a href={lessonLink(puzzle)}>Explore this in {info.lesson} <span aria-hidden="true">→</span></a></p>
        </section>
      )}

      <div className="play-controls daily-actions">
        {done ? (
          <button type="button" className="btn-theme primary" onClick={share} data-umami-event="cdaily-share">
            {copied ? 'Copied!' : 'Copy my result'}
          </button>
        ) : (
          <button type="button" className="btn-theme" onClick={reveal}>Show the answer</button>
        )}
        <a className="daily-practice" href={info.href}>Open {info.lesson} <span aria-hidden="true">→</span></a>
      </div>
      {!done && <p className="daily-note">Showing the answer means today won't count toward your streak.</p>}

      <section className="rules-card">
        <h2>How the puzzle of the day works</h2>
        <ul className="rules">
          <li>There's one new puzzle every day, the same for everyone. Each weekday has its own kind: Monday, name a
            cellular automaton's class; Tuesday, Collatz; Wednesday, a tag system; Thursday, find a cellular automaton's
            rule; Friday, a Turing machine. Weekends bring a surprise.</li>
          <li>Take as many tries as you need. Solve it on consecutive days to build your <strong>streak</strong>. Weekends
            never break a streak, though solving on a weekend adds to it; miss a weekday and it starts over.</li>
          <li>Your streak and <a href="/progress/#computing-badges">badges</a> are saved in this browser only.</li>
        </ul>
      </section>
    </main>
  );
}
