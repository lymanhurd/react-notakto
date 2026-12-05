import { useEffect, useMemo, useRef, useState } from 'react';
import '../../shared/theme.css';
import '../lesson.css';
import './tag.css';
import {
  COLLATZ, PRESETS, type Outcome, type TagSystem, Runner, alphabet, collatzShortcut, formatRules, isHalted, parseRules,
  repeatedSymbol, ruleMap, step, validate,
} from './logic';

/** Step-by-step mode keeps every word, so it stops at this many steps (Run to the end has no such limit). */
const MAX_HISTORY = 5000;
/** ...or when the words it keeps add up to this many symbols. */
const MAX_HISTORY_SYMBOLS = 2_000_000;
/** The picture shows at most this many of the latest steps, and this many cells across. */
const PICTURE_ROWS = 400;
const PICTURE_COLS = 1200;
/** Steps per second for each playback speed. */
const SPEEDS = [['Slow', 2], ['Medium', 8], ['Fast', 60], ['Fastest', 600]] as const;

/** Okabe–Ito colors, which stay distinct for common kinds of color blindness. */
const PALETTE = ['#0072b2', '#e69f00', '#009e73', '#cc79a7', '#56b4e9', '#d55e00', '#f0e442', '#999999'];

const sameSystem = (a: TagSystem, b: TagSystem) =>
  a.m === b.m && a.halt === b.halt && formatRules(a.rules) === formatRules(b.rules);

const fmt = (n: number) => n.toLocaleString('en-US');

/** "4 steps" / "1 step". */
const plural = (n: number, word: string) => `${fmt(n)} ${word}${n === 1 ? '' : 's'}`;

interface Setup {
  system: TagSystem;
  word: string;
}

function setupFromUrl(): Setup {
  const q = new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search);
  const preset = PRESETS.find(p => p.id === q.get('preset')) ?? PRESETS[0];
  if (!q.has('rules')) return { system: preset.system, word: q.get('word') ?? preset.word };
  const m = Number(q.get('m'));
  const { rules } = parseRules(q.get('rules') ?? '');
  return {
    system: { m: Number.isInteger(m) && m >= 1 && m <= 20 ? m : 2, rules, halt: (q.get('halt') ?? '').slice(0, 1) },
    word: (q.get('word') ?? '').replace(/\s/g, ''),
  };
}

function writeUrl({ system, word }: Setup) {
  const preset = PRESETS.find(p => sameSystem(p.system, system));
  const q = new URLSearchParams();
  if (preset) {
    q.set('preset', preset.id);
  } else {
    q.set('m', String(system.m));
    q.set('rules', system.rules.map(([s, p]) => `${s}:${p}`).join(','));
    if (system.halt) q.set('halt', system.halt);
  }
  q.set('word', word);
  try {
    window.history.replaceState(null, '', `${window.location.pathname}?${q}`);
  } catch {
    // Not available in some test environments; the page works without it.
  }
}

/** Colors for each symbol: for 0/1 systems, 1 is ink and 0 is blank, like a cellular automaton. */
function symbolColors(symbols: string[], ink: string, blank: string): Map<string, string> {
  const binary = symbols.length <= 3 && symbols.includes('0') && symbols.includes('1');
  let next = 0;
  return new Map(symbols.map(s => {
    if (binary && s === '0') return [s, blank];
    if (binary && s === '1') return [s, ink];
    return [s, PALETTE[next++ % PALETTE.length]];
  }));
}

function drawPicture(
  canvas: HTMLCanvasElement, rows: string[], m: number, slide: boolean, colors: Map<string, string>, width: number,
) {
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return;
  const blank = getComputedStyle(canvas).getPropertyValue('--tag-blank').trim() || '#fffdf7';
  ctx.fillStyle = blank;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  rows.forEach((row, y) => {
    const offset = slide ? y * m : 0;
    let x = offset;
    for (const c of row) {
      if (x >= width) break;
      const color = colors.get(c);
      if (color && color !== blank) {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      }
      x++;
    }
  });
}

/** A word in the step list: the deleted front, the rest, and what this step appends. */
const StepWord = ({ word, m, appended, halted }: { word: string; m: number; appended: string | null; halted: boolean }) => {
  const chars = [...word];
  const front = halted ? '' : chars.slice(0, m).join('');
  let rest = halted ? word : chars.slice(m).join('');
  const LIMIT = 60;
  let hidden = 0;
  if ([...rest].length > LIMIT) {
    const r = [...rest];
    hidden = r.length - LIMIT;
    rest = `${r.slice(0, LIMIT / 2).join('')}…${r.slice(-LIMIT / 2).join('')}`;
  }
  return (
    <span className="tag-word">
      {front && (
        <span className="tag-deleted">
          <span className="tag-head">{front[0]}</span>
          {front.slice(1)}
        </span>
      )}
      <span>{rest || (halted ? '(empty)' : '')}</span>
      {appended !== null && <span className="tag-appended">{appended || '∅'}</span>}
      {hidden > 0 && <span className="visually-hidden"> ({hidden} symbols not shown)</span>}
    </span>
  );
};

/** Plot word length against step as a small line chart. */
const LengthChart = ({ lengths, stride, label }: { lengths: number[]; stride: number; label: string }) => {
  if (lengths.length < 2) return null;
  const W = 600;
  const H = 160;
  const max = Math.max(...lengths, 1);
  const points = lengths.map((l, i) => `${((i / (lengths.length - 1)) * W).toFixed(1)},${(H - (l / max) * (H - 8) - 4).toFixed(1)}`).join(' ');
  const lastStep = (lengths.length - 1) * stride;
  return (
    <figure className="tag-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} preserveAspectRatio="none">
        <polyline points={points} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption>
        Length of the word over the first {plural(lastStep, 'step')} (tallest point: {plural(max, 'symbol')}).
      </figcaption>
    </figure>
  );
};

type TraceEnd = { kind: 'halt' } | { kind: 'cycle'; start: number } | { kind: 'full' } | null;

const TagSystems = () => {
  const [setup, setSetup] = useState(setupFromUrl);
  const { system, word } = setup;
  const [mDraft, setMDraft] = useState(String(system.m));
  const [rulesDraft, setRulesDraft] = useState(formatRules(system.rules));
  const [haltDraft, setHaltDraft] = useState(system.halt);
  const [wordDraft, setWordDraft] = useState(word);
  const [ruleErrors, setRuleErrors] = useState<string[]>([]);
  const [randomLength, setRandomLength] = useState('12');
  const [collatzN, setCollatzN] = useState(String(word.length));

  const errors = useMemo(() => [...ruleErrors, ...validate(system, word)], [ruleErrors, system, word]);
  const valid = errors.length === 0;
  const rules = useMemo(() => ruleMap(system), [system]);
  const symbols = useMemo(() => alphabet(system), [system]);
  const preset = PRESETS.find(p => sameSystem(p.system, system));
  const isCollatz = sameSystem(system, COLLATZ);

  // Step-by-step trace: every word so far, and where each one first appeared (to spot a repeat).
  const [history, setHistory] = useState<string[]>([word]);
  const seen = useRef(new Map<string, number>([[word, 0]]));
  const symbolCount = useRef(word.length);
  const [end, setEnd] = useState<TraceEnd>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [slide, setSlide] = useState(false);

  // Run to the end.
  const [runner, setRunner] = useState<Runner | null>(null);
  const [runOutcome, setRunOutcome] = useState<Outcome | null>(null);
  const [runTick, setRunTick] = useState(0);
  const [runPaused, setRunPaused] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const resetTrace = (w: string) => {
    setHistory([w]);
    seen.current = new Map([[w, 0]]);
    symbolCount.current = w.length;
    setEnd(null);
    setPlaying(false);
    setRunner(null);
    setRunOutcome(null);
    setRunPaused(false);
  };

  const apply = (next: Setup) => {
    setSetup(next);
    resetTrace(next.word);
  };

  useEffect(() => writeUrl(setup), [setup]);

  const loadPreset = (id: string) => {
    const p = PRESETS.find(x => x.id === id);
    if (!p) return;
    setMDraft(String(p.system.m));
    setRulesDraft(formatRules(p.system.rules));
    setHaltDraft(p.system.halt);
    setWordDraft(p.word);
    setRuleErrors([]);
    setCollatzN(String(p.word.length));
    apply({ system: p.system, word: p.word });
  };

  const setWord = (w: string) => {
    setWordDraft(w);
    apply({ system, word: w });
  };

  /** Take n steps of the trace (fewer if it ends). */
  const stepTrace = (n: number) => {
    if (!valid || end) return;
    const out = history.slice();
    let finished: TraceEnd = null;
    for (let i = 0; i < n; i++) {
      const next = step(system, rules, out[out.length - 1]);
      if (next === null) {
        finished = { kind: 'halt' };
        break;
      }
      if (out.length > MAX_HISTORY || symbolCount.current + next.length > MAX_HISTORY_SYMBOLS) {
        finished = { kind: 'full' };
        break;
      }
      out.push(next);
      symbolCount.current += next.length;
      const before = seen.current.get(next);
      if (before !== undefined) {
        finished = { kind: 'cycle', start: before };
        break;
      }
      seen.current.set(next, out.length - 1);
      if (isHalted(system, next)) {
        finished = { kind: 'halt' };
        break;
      }
    }
    setHistory(out);
    if (finished) {
      setEnd(finished);
      setPlaying(false);
    }
  };

  const back = () => {
    if (history.length < 2) return;
    setPlaying(false);
    const last = history[history.length - 1];
    if (seen.current.get(last) === history.length - 1) seen.current.delete(last);
    symbolCount.current -= last.length;
    setHistory(history.slice(0, -1));
    setEnd(null);
  };

  // Playback.
  useEffect(() => {
    if (!playing) return;
    const perSecond = SPEEDS[speed][1];
    const interval = Math.max(1000 / perSecond, 16);
    const perTick = Math.max(1, Math.round(perSecond * interval / 1000));
    const id = window.setInterval(() => stepTrace(perTick), interval);
    return () => window.clearInterval(id);
  });

  // Run to the end, a chunk at a time so the page stays responsive.
  useEffect(() => {
    if (!runner || runOutcome || runPaused) return;
    const id = window.setTimeout(() => {
      const outcome = runner.advance(250_000);
      if (outcome) setRunOutcome(outcome);
      setRunTick(t => t + 1);
    }, 0);
    return () => window.clearTimeout(id);
  }, [runner, runOutcome, runPaused, runTick]);

  const startRun = () => {
    if (!valid) return;
    setPlaying(false);
    setRunOutcome(null);
    setRunPaused(false);
    setRunner(new Runner(system, word));
  };

  const current = history[history.length - 1];
  const t = history.length - 1;
  const halted = end?.kind === 'halt' || (valid && isHalted(system, current));

  // Picture.
  const firstRow = Math.max(0, history.length - PICTURE_ROWS);
  const pictureRows = history.slice(firstRow);
  const fullWidth = pictureRows.reduce((w, r, i) => Math.max(w, [...r].length + (slide ? i * system.m : 0)), 1);
  const pictureWidth = Math.min(fullWidth, PICTURE_COLS);
  // Cells are as wide as fits in about 900 pixels (at most 10), and no taller than they are wide,
  // shrinking to fit the rows in about 700 pixels.
  const cellWidth = Math.min(10, 900 / pictureWidth);
  const cellHeight = Math.min(cellWidth, 700 / pictureRows.length);
  const colors = useMemo(() => {
    const css = typeof document === 'undefined' ? null : getComputedStyle(document.documentElement);
    const ink = css?.getPropertyValue('--ink').trim() || '#18234a';
    return symbolColors(symbols, ink, '');
  }, [symbols]);

  useEffect(() => {
    if (canvasRef.current) drawPicture(canvasRef.current, pictureRows, system.m, slide, colors, pictureWidth);
  });

  // Collatz numbers: the number of a's each time the word is all a's.
  const collatzSeen = isCollatz
    ? history.filter(w => repeatedSymbol(w) === 'a').map(w => w.length)
    : [];
  const collatzStart = isCollatz && repeatedSymbol(word) === 'a' ? word.length : null;
  const collatzExpected = collatzStart ? collatzShortcut(collatzStart) : [];

  const recent = history.slice(-10).map((w, i, arr) => {
    const index = history.length - arr.length + i;
    const isLast = index === history.length - 1;
    const wHalted = valid && isHalted(system, w);
    const appended = wHalted || isLast ? null : (rules.get([...w][0]) ?? '');
    return { w, index, wHalted, appended };
  });

  const status = !valid
    ? 'Fix the problems above to run this system.'
    : end?.kind === 'cycle'
      ? `Step ${fmt(t)} repeats the word from step ${fmt(end.start)}, so from here it cycles forever, every ${plural(t - end.start, 'step')}.`
      : halted
        ? `Halted after ${plural(t, 'step')}: ${current.startsWith(system.halt) && system.halt ? `the word starts with the halting symbol ${system.halt}` : `the word is shorter than ${system.m}`}.`
        : end?.kind === 'full'
          ? `Step-by-step mode stops at ${fmt(t)} steps. Use Run to the end to keep going.`
          : `Step ${fmt(t)}: the word has ${plural([...current].length, 'symbol')}.`;

  const outcomeText = (o: Outcome) =>
    o.kind === 'halt'
      ? `Halts after ${plural(o.steps, 'step')}, at the word ${o.word.length > 40 ? `${o.word.slice(0, 40)}…` : o.word || '(empty)'}.`
      : o.kind === 'cycle'
        ? `Reaches a cycle: from step ${fmt(o.start)} on, the same ${plural(o.period, 'word')} repeat forever (a cycle of length ${fmt(o.period)}).`
        : `Still going after ${plural(o.steps, 'step')}, with a word ${plural(o.length, 'symbol')} long. Neither a halt nor a cycle has shown up yet.`;

  return (
    <main id="main" className="lesson-page tag-page">
      <p className="eyebrow">Computing in the Small</p>
      <h1>Tag Systems</h1>
      <p className="lesson-lead">
        Take a word made of a few symbols. Look at its first symbol, cross off the first few symbols, and add a short
        word to the end that depends only on the symbol you looked at. Repeat. That's a <strong>tag system</strong>,
        one of the simplest machines ever invented, and still powerful enough to compute anything a computer can.
      </p>

      <section className="tag-explorer" aria-labelledby="explorer-heading">
        <h2 id="explorer-heading" className="visually-hidden">Explorer</h2>

        <div className="tag-presets" role="group" aria-label="Examples">
          {PRESETS.map(p => (
            <button
              key={p.id}
              type="button"
              className="btn-theme"
              aria-pressed={preset?.id === p.id}
              onClick={() => loadPreset(p.id)}
            >
              {p.name}
            </button>
          ))}
        </div>
        <p className="tag-hint">{preset ? preset.blurb : 'Your own system. Share it by copying the address bar.'}</p>

        <div className="tag-controls">
          <fieldset className="tag-group tag-system">
            <legend>The system</legend>
            <div className="tag-row">
              <label htmlFor="tag-m">Deletion number</label>
              <input
                id="tag-m"
                type="number"
                inputMode="numeric"
                min={1}
                max={20}
                value={mDraft}
                onChange={e => {
                  setMDraft(e.target.value);
                  const n = Number(e.target.value);
                  if (Number.isInteger(n) && n >= 1 && n <= 20) apply({ system: { ...system, m: n }, word });
                }}
                onBlur={() => setMDraft(String(system.m))}
              />
              <span className="tag-hint">symbols crossed off each step</span>
            </div>
            <label htmlFor="tag-rules" className="tag-label">Rules, one per line</label>
            <textarea
              id="tag-rules"
              rows={Math.max(3, system.rules.length + 1)}
              spellCheck={false}
              aria-describedby="tag-rules-hint"
              value={rulesDraft}
              onChange={e => {
                setRulesDraft(e.target.value);
                const parsed = parseRules(e.target.value);
                setRuleErrors(parsed.errors);
                if (!parsed.errors.length) apply({ system: { ...system, rules: parsed.rules }, word });
              }}
            />
            <p className="tag-hint" id="tag-rules-hint">
              Write each rule as <code>a → bc</code> (or <code>a -&gt; bc</code>). Every symbol is a single letter or
              digit. Leave the right side empty to append nothing.
            </p>
            <div className="tag-row">
              <label htmlFor="tag-halt">Halting symbol</label>
              <input
                id="tag-halt"
                className="tag-short"
                type="text"
                maxLength={1}
                spellCheck={false}
                value={haltDraft}
                onChange={e => {
                  const h = e.target.value.trim().slice(0, 1);
                  setHaltDraft(h);
                  apply({ system: { ...system, halt: h }, word });
                }}
              />
              <span className="tag-hint">optional: the run stops when it reaches the front</span>
            </div>
          </fieldset>

          <fieldset className="tag-group">
            <legend>Starting word</legend>
            <label htmlFor="tag-word" className="tag-label">Word</label>
            <input
              id="tag-word"
              className="tag-word-input"
              type="text"
              spellCheck={false}
              autoComplete="off"
              value={wordDraft}
              onChange={e => setWord(e.target.value.replace(/\s/g, ''))}
            />
            <div className="tag-row">
              <label htmlFor="tag-random-length">Length</label>
              <input
                id="tag-random-length"
                type="number"
                inputMode="numeric"
                min={1}
                max={1000}
                value={randomLength}
                onChange={e => setRandomLength(e.target.value)}
              />
              <button
                type="button"
                className="btn-theme"
                disabled={!symbols.filter(s => s !== system.halt).length}
                onClick={() => {
                  const pool = symbols.filter(s => s !== system.halt);
                  const n = Math.min(1000, Math.max(1, Math.round(Number(randomLength)) || 12));
                  setWord(Array.from({ length: n }, () => pool[Math.floor(Math.random() * pool.length)]).join(''));
                }}
              >
                Random word
              </button>
            </div>
            {isCollatz && (
              <div className="tag-row">
                <label htmlFor="tag-collatz-n">Start from n =</label>
                <input
                  id="tag-collatz-n"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={10000}
                  value={collatzN}
                  onChange={e => setCollatzN(e.target.value)}
                />
                <button
                  type="button"
                  className="btn-theme"
                  onClick={() => {
                    const n = Math.min(10000, Math.max(1, Math.round(Number(collatzN)) || 1));
                    setCollatzN(String(n));
                    setWord('a'.repeat(n));
                  }}
                >
                  Make the word
                </button>
              </div>
            )}
            {preset?.id === 'post' && (
              <>
                <p className="tag-hint">Try these starting words:</p>
                <ul className="tag-tries">
                  {[
                    ['100100100000', 'halts after 418 steps'],
                    ['100000', 'cycles after 17 steps'],
                    ['100100100000100000', 'cycles after 2,141 steps'],
                    ['100100100100100100000100000', 'cycles after 24,560 steps'],
                  ].map(([w, text]) => (
                    <li key={w}>
                      <button type="button" className="btn-theme tag-try" onClick={() => setWord(w)}>
                        <code>{w}</code>
                      </button>{' '}
                      {text}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </fieldset>
        </div>

        {errors.length > 0 && (
          <div className="tag-errors" role="alert">
            {errors.map(e => <p key={e}>{e}</p>)}
          </div>
        )}

        <section className="tag-group tag-run" aria-labelledby="run-heading">
          <h3 id="run-heading">Step through it</h3>
          <div className="tag-buttons">
            <button type="button" className="btn-theme primary" disabled={!valid || !!end || halted} onClick={() => stepTrace(1)}>
              Step
            </button>
            <button
              type="button"
              className="btn-theme"
              disabled={!valid || !!end || halted}
              aria-pressed={playing}
              onClick={() => setPlaying(p => !p)}
            >
              {playing ? 'Pause' : 'Play'}
            </button>
            <button type="button" className="btn-theme" disabled={history.length < 2} onClick={back}>
              Back
            </button>
            <button type="button" className="btn-theme" disabled={history.length < 2} onClick={() => resetTrace(word)}>
              Reset
            </button>
            <label className="tag-speed">
              Speed{' '}
              <select value={speed} onChange={e => setSpeed(Number(e.target.value))}>
                {SPEEDS.map(([name], i) => <option key={name} value={i}>{name}</option>)}
              </select>
            </label>
          </div>
          <p className="tag-status" role="status">{status}</p>

          <ol className="tag-steps" aria-label="Latest steps">
            {recent.map(({ w, index, wHalted, appended }) => (
              <li key={index} className={index === t ? 'current' : undefined}>
                <span className="tag-step-number">{fmt(index)}</span>
                <StepWord word={w} m={system.m} appended={appended} halted={wHalted} />
                {isCollatz && repeatedSymbol(w) === 'a' && <span className="tag-note">n = {fmt(w.length)}</span>}
                {end?.kind === 'cycle' && index === t && <span className="tag-note">same as step {fmt(end.start)}</span>}
              </li>
            ))}
          </ol>
          <ul className="tag-legend">
            <li><span className="tag-deleted"><span className="tag-head">x</span>yz</span> crossed off; the first one picks the rule</li>
            <li><span className="tag-appended">abc</span> added to the end</li>
          </ul>

          {isCollatz && (
            <div className="tag-collatz">
              <p>
                <strong>Collatz numbers so far:</strong>{' '}
                {collatzSeen.length ? collatzSeen.map(fmt).join(', ') : 'none yet'}
              </p>
              {collatzStart !== null && (
                <p className="tag-hint">
                  Starting from {fmt(collatzStart)}, the shortcut Collatz rule (halve an even number; take an odd n to
                  (3n + 1)/2) gives {collatzExpected.slice(0, 30).map(fmt).join(', ')}{collatzExpected.length > 30 ? ', …' : ''}.
                </p>
              )}
            </div>
          )}

          <figure className="tag-figure">
            <div className="tag-toolbar">
              <label className="tag-check">
                <input type="checkbox" checked={slide} onChange={e => setSlide(e.target.checked)} />
                Slide each row left as symbols are crossed off
              </label>
              <ul className="tag-swatches" aria-label="Colors">
                {symbols.map(s => (
                  <li key={s}>
                    <span className="tag-swatch" style={{ background: colors.get(s) || 'var(--tag-blank)' }} aria-hidden="true" />
                    <code>{s}</code>
                  </li>
                ))}
              </ul>
            </div>
            <div className="tag-canvas-wrap">
              <canvas
                ref={canvasRef}
                className="tag-canvas"
                width={pictureWidth}
                height={pictureRows.length}
                style={{ width: `${pictureWidth * cellWidth}px`, height: `${pictureRows.length * cellHeight}px` }}
                role="img"
                aria-label={`Picture of steps ${fmt(firstRow)} to ${fmt(t)}, one row per step, one colored square per symbol.`}
              />
            </div>
            <figcaption>
              Each row is the word at one step, with time running down the page.
              {firstRow > 0 && ` Only the latest ${fmt(PICTURE_ROWS)} steps are shown.`}
              {fullWidth > PICTURE_COLS && ` Words are cut off after ${fmt(PICTURE_COLS)} symbols.`}
            </figcaption>
          </figure>
        </section>

        <section className="tag-group tag-run" aria-labelledby="end-heading">
          <h3 id="end-heading">Run to the end</h3>
          <p className="tag-hint">
            Runs without stopping until the word halts or repeats a word it had before, which means it will cycle
            forever. It gives up after {fmt(50_000_000)} steps.
          </p>
          <div className="tag-buttons">
            <button type="button" className="btn-theme primary" disabled={!valid || (!!runner && !runOutcome && !runPaused)} onClick={startRun}>
              {runner ? 'Run again' : 'Run to the end'}
            </button>
            {runner && !runOutcome && (
              <button type="button" className="btn-theme" onClick={() => setRunPaused(p => !p)}>
                {runPaused ? 'Continue' : 'Stop'}
              </button>
            )}
          </div>
          <p className="tag-status" aria-live="polite">
            {runner && (runOutcome
              ? outcomeText(runOutcome)
              : `${runPaused ? 'Stopped' : 'Running'}: step ${fmt(runner.steps)}, longest word so far ${plural(runner.maxLength, 'symbol')}.`)}
          </p>
          {runner && (
            <LengthChart
              lengths={runner.lengths}
              stride={runner.stride}
              label={`Chart of word length against step. The longest word has ${plural(runner.maxLength, 'symbol')}.`}
            />
          )}
        </section>
      </section>

      <section className="tag-about" aria-labelledby="about-tag-heading">
        <h2 id="about-tag-heading">Post's problem of tag</h2>
        <p>
          In 1921 the logician <strong>Emil Post</strong> studied the system with deletion number 3 and the rules
          0 → 00 and 1 → 1101. He wanted to know whether every starting word eventually halts or falls into a cycle.
          A century later, nobody knows. Computers have checked every starting word up to length 75, and all of them do
          end up halting or cycling, but some take hundreds of billions of steps to get there. No one has found a
          proof that they always will, or a word that grows forever.
        </p>
        <p>
          Notice that only every third symbol matters: the symbols in between are crossed off without being looked at.
          Try changing them in a starting word and see whether the run changes.
        </p>
        <h2>Tag systems and 3N+1</h2>
        <p>
          The Collatz system has deletion number 2 and the rules a → bc, b → a, c → aaa. Start it with n copies of
          a. Whenever the word is all a's again, the number of a's is the next number in the 3N+1 sequence, taking an
          odd number n straight to (3n + 1)/2. So asking whether this tag system always halts is the same as asking
          whether the 3N+1 sequence always reaches 1, which is another famous unsolved problem.
        </p>
        <h2>Simple, but universal</h2>
        <p>
          In the early 1960s Marvin Minsky and John Cocke showed that tag systems with deletion number 2 can simulate
          any Turing machine, and so any computer program. That is why questions like Post's are so hard: a simple
          enough rule can hide a whole computer inside it, and there is no general way to predict whether a computer
          program will ever stop.
        </p>
      </section>

      <p className="tag-back">
        <a href="/computing/">Back to all lessons</a>
      </p>
    </main>
  );
};

export default TagSystems;
