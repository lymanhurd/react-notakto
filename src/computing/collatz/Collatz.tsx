import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { markExplored } from '../explored';
import '../../shared/theme.css';
import '../lesson.css';
import '../tag-systems/tag.css';
import './collatz.css';
import {
  KNOWN_CYCLES, MAX_STEPS, type Outcome, type RuleKind,
  cycleFrom, dropsBelow, formatNumber, isEven, log10Abs, next, outcomeOf, parseStart, peak, runToEnd, stepsUpTo,
} from './logic';
import { Cite, Oeis, ReferenceList } from './references';
import { H, PAD, W, dotCenter, nearestStart } from './startsChart';

/** The path shows at most this many of the latest numbers. */
const PATH_SHOWN = 600;
/** Steps per second for each playback speed. */
const SPEEDS = [['Slow', 1], ['Medium', 4], ['Fast', 20], ['Fastest', 200]] as const;
/** How far the chart of steps for every start can go. */
const RANGES = [1000, 10_000, 100_000] as const;

interface Preset { start: bigint; blurb: string }

const PRESETS: Preset[] = [
  { start: 6n, blurb: '6 → 3 → 10 → 5 → 16 → 8 → 4 → 2 → 1.' },
  { start: 7n, blurb: 'Climbs as high as 52 before it falls to 1.' },
  { start: 9n, blurb: 'After 9 → 28 → 14 it reaches 7, and from there it follows the path of 7.' },
  { start: 27n, blurb: 'A small start with a long trip: 111 steps, climbing as high as 9,232.' },
];

/** Starts that need more steps than any smaller start (OEIS A006877), a few of them. */
const RECORDS = [97n, 871n, 6171n, 77_031n, 837_799n];

const RECORD_RUNS = RECORDS.map(n => {
  const run = runToEnd(n, 'standard');
  return { n, steps: run.path.length - 1, top: peak(run.path).value };
});

/** Starts are kept to this size: bigger ones don't show anything new. */
const MAX_START = 1_000_000n;
const inBounds = (n: bigint | null): n is bigint => n !== null && n <= MAX_START && n >= -MAX_START;

/** The negative starts (and 0) offered in the Going negative section. */
const NEGATIVE_STARTS = [0n, -1n, -5n, -17n];

/** (3n + 1)/2 or n/2 with a horizontal fraction bar. */
const Frac = ({ top, bottom = '2' }: { top: string; bottom?: string }) => (
  <span className="collatz-frac" role="math" aria-label={`(${top}) / ${bottom}`}>
    <span className="collatz-frac-top" aria-hidden="true">{top}</span>
    <span className="collatz-frac-bottom" aria-hidden="true">{bottom}</span>
  </span>
);

const fmt = (n: number) => n.toLocaleString('en-US');

/** Reduce motion is on, in the operating system or the site's own settings. */
const reduceMotion = () => typeof document !== 'undefined'
  && (document.documentElement.classList.contains('a11y-calm') || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true);
const plural = (n: number, word: string) => `${fmt(n)} ${word}${n === 1 ? '' : 's'}`;

function readUrl(): { start: bigint; rule: RuleKind } {
  const q = new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search);
  return {
    start: (n => (inBounds(n) ? n : 27n))(parseStart(q.get('n') ?? '')),
    rule: q.get('rule') === 'shortcut' ? 'shortcut' : 'standard',
  };
}

function writeUrl(start: bigint, rule: RuleKind) {
  const q = new URLSearchParams({ n: start.toString() });
  if (rule === 'shortcut') q.set('rule', 'shortcut');
  try {
    window.history.replaceState(null, '', `${window.location.pathname}?${q}`);
  } catch {
    // Not available in some test environments; the page works without it.
  }
}

type PanelId = 'rule' | 'display';
type View = 'path' | 'chart' | 'starts';
type Scale = 'linear' | 'log';
interface Layout {
  panels: Record<PanelId, boolean>;
  view: View;
  scale: Scale;
  range: number;
}
const LAYOUT_KEY = 'collatz-layout-v1';
const DEFAULT_LAYOUT: Layout = { panels: { rule: true, display: true }, view: 'path', scale: 'linear', range: 10_000 };

function loadLayout(): Layout {
  try {
    const saved = JSON.parse(localStorage.getItem(LAYOUT_KEY) ?? '{}') as Partial<Layout>;
    const layout = { ...DEFAULT_LAYOUT, ...saved, panels: { ...DEFAULT_LAYOUT.panels, ...saved.panels } };
    if (!RANGES.includes(layout.range as (typeof RANGES)[number])) layout.range = DEFAULT_LAYOUT.range;
    return layout;
  } catch {
    return DEFAULT_LAYOUT;
  }
}

/** A cycle written out as a chain, e.g. −5 → −14 → −7 → −20 → −10 → −5. */
const Chain = ({ numbers }: { numbers: bigint[] }) => (
  <span className="collatz-chain">
    {numbers.map((n, i) => (
      <span key={i}>
        {i > 0 && <span aria-hidden="true"> → </span>}
        <span className={`collatz-num ${isEven(n) ? 'even' : 'odd'}`}>{formatNumber(n)}</span>
      </span>
    ))}
  </span>
);

/** The numbers in the path plotted against the step. */
const PathChart = ({ path, scale, peakStep, cycle, dropStep }: {
  path: bigint[]; scale: Scale; peakStep: number; cycle: { start: number; period: number } | null; dropStep: number | null;
}) => {
  const W = 1000;
  const H = 320;
  const pad = 6;
  const negative = path.some(n => n < 0n);
  // Log scale uses the size of each number; plain numbers are fine on the linear scale until they get huge.
  const values = path.map(n => (scale === 'log' ? log10Abs(n) : Number(n)));
  const finite = values.every(Number.isFinite);
  const ys = finite ? values : path.map(n => log10Abs(n));
  const lo = Math.min(0, ...ys);
  const hi = Math.max(...ys, lo + 1);
  const last = Math.max(1, path.length - 1);
  const x = (i: number) => (i / last) * W;
  const y = (v: number) => H - pad - ((v - lo) / (hi - lo)) * (H - 2 * pad);
  const points = ys.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const top = path[peakStep];
  const logged = scale === 'log' || !finite;
  const label = `Chart of the ${plural(path.length, 'number')} in the path${logged ? ', on a logarithmic scale' : ''}. `
    + `The highest is ${formatNumber(top)}, at step ${fmt(peakStep)}.`;
  return (
    <figure className="collatz-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} preserveAspectRatio="none">
        {cycle && <rect className="tag-chart-cycle" x={x(cycle.start)} y={0} width={W - x(cycle.start)} height={H} />}
        {lo < 0 && <line className="collatz-axis" x1={0} x2={W} y1={y(0)} y2={y(0)} vectorEffect="non-scaling-stroke" />}
        {dropStep !== null && !logged && (
          <line className="collatz-start-line" x1={0} x2={W} y1={y(ys[0])} y2={y(ys[0])} vectorEffect="non-scaling-stroke" />
        )}
        <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        {path.length <= 300 && ys.map((v, i) => (
          <circle key={i} cx={x(i)} cy={y(v)} r={3.2} className={isEven(path[i]) ? 'even' : 'odd'} vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      <div className="collatz-chart-axis" aria-hidden="true">
        <span>step 0</span>
        <span>step {fmt(path.length - 1)}</span>
      </div>
      <figcaption>
        Each point is one number of the path, with time running left to right
        {logged ? ` and height showing the number of digits (a logarithmic scale${negative ? ', of the size of each number' : ''})` : ''}.
        The highest is {formatNumber(top)}, at step {fmt(peakStep)}.
        {dropStep !== null && !logged && ' The dashed line is the starting number.'}
        {cycle && ' The shaded part is one time around the cycle.'}
      </figcaption>
    </figure>
  );
};


/** Steps to reach 1 for every start up to `range`, one dot each. Clicking a dot runs that start. */
const StartsChart = ({ range, rule, start, onPick }: {
  range: number; rule: RuleKind; start: bigint; onPick: (n: bigint) => void;
}) => {
  const steps = useMemo(() => stepsUpTo(range, rule), [range, rule]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  let most = 1;
  let mostAt = 1;
  for (let n = 1; n <= range; n++) {
    if (steps[n] > most) {
      most = steps[n];
      mostAt = n;
    }
  }

  const inRange = start >= 1n && start <= BigInt(range);
  const mark = inRange ? Number(start) : null;
  // The selected start: picked by a click or the arrow keys, circled, and run with the Run button or Enter.
  const [chosen, setChosen] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const selected = chosen !== null && chosen <= range ? chosen : mark;
  const selectedRun = useMemo(() => {
    if (selected === null) return null;
    const run = runToEnd(BigInt(selected), rule);
    return { steps: run.path.length - 1, top: peak(run.path).value };
  }, [selected, rule]);
  const select = (n: number) => {
    setChosen(n);
    setNote(`${fmt(n)} selected: ${plural(steps[n], 'step')}. Press Enter to run it.`);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext?.('2d');
    if (!canvas || !ctx) return;
    const css = getComputedStyle(canvas);
    const ink = css.getPropertyValue('--accent').trim() || '#2456c7';
    const hot = css.getPropertyValue('--collatz-odd').trim() || '#d55e00';
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = ink;
    const size = range <= 1000 ? 3 : range <= 10_000 ? 2 : 1;
    for (let n = 1; n <= range; n++) {
      const px = PAD + ((n - 1) / Math.max(1, range - 1)) * (W - 2 * PAD - size);
      const py = H - PAD - size - (steps[n] / most) * (H - 2 * PAD - size);
      ctx.fillRect(px, py, size, size);
    }
    if (selected !== null) {
      const [cx, cy] = dotCenter(selected, steps[selected], range, most);
      ctx.strokeStyle = hot;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 9, 0, Math.PI * 2);
      ctx.stroke();
    }
  }, [steps, most, range, selected]);

  const onKey = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    const from = selected ?? 1;
    const jump = e.shiftKey ? 10 : 1;
    const moves: Record<string, number> = {
      ArrowLeft: from - jump, ArrowRight: from + jump, ArrowDown: from - jump, ArrowUp: from + jump,
      PageDown: from - Math.max(10, range / 100), PageUp: from + Math.max(10, range / 100), Home: 1, End: range,
    };
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (selected !== null) onPick(BigInt(selected));
      return;
    }
    if (!(e.key in moves)) return;
    e.preventDefault();
    select(Math.max(1, Math.min(range, Math.round(moves[e.key]))));
  };

  // Pick the dot nearest the click, measuring the distance on screen in both directions.
  const pick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = rect.width / W;
    const sy = rect.height / H;
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    select(nearestStart(steps, range, most, cx / sx, cy / sy, sx, sy));
  };

  return (
    <figure className="collatz-starts">
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="collatz-starts-canvas"
        tabIndex={0}
        role="application"
        aria-roledescription="chart"
        aria-label={`Steps to reach 1 for every start from 1 to ${fmt(range)}. The most is ${fmt(most)} steps, for ${fmt(mostAt)}.`}
        aria-describedby="collatz-starts-keys"
        onClick={pick}
        onKeyDown={onKey}
      />
      <p id="collatz-starts-keys" className="visually-hidden">
        Left and Right arrow keys select the next start (with Shift, 10 at a time; Page Up and Page Down further),
        and say how many steps it takes. Enter runs the selected start.
      </p>
      <p className="visually-hidden" aria-live="polite">{note}</p>
      <div className="collatz-chart-axis" aria-hidden="true">
        <span>1</span>
        <span>{fmt(range)}</span>
      </div>
      <div className="collatz-selection">
        {selected !== null && selectedRun ? (
          <>
            <span>
              <strong>{fmt(selected)}</strong> takes {plural(selectedRun.steps, 'step')} and climbs as high as{' '}
              {formatNumber(selectedRun.top)}.
            </span>
            <button type="button" className="btn-theme primary tag-small" onClick={() => onPick(BigInt(selected))}>
              Run {fmt(selected)}
            </button>
          </>
        ) : (
          <span>Click a dot to select a start.</span>
        )}
      </div>
      <figcaption>
        One dot for each start from 1 to {fmt(range)}: across is the start, up is the number of steps it takes to
        reach 1{rule === 'shortcut' ? ', counting each shortcut as one step' : <> (<Oeis id="A006577" />)</>}.
        The most is {fmt(most)} steps, for {fmt(mostAt)}.
        {' '}Click a dot to circle it, then press Run to follow that start. Or Tab to the chart, select with the arrow
        keys and press Enter.
      </figcaption>
    </figure>
  );
};

const Collatz = () => {
  const [initial] = useState(readUrl);
  const [start, setStart] = useState(initial.start);
  const [rule, setRule] = useState<RuleKind>(initial.rule);
  const [startDraft, setStartDraft] = useState(formatNumber(initial.start));
  const [layout, setLayout] = useState(loadLayout);
  const { panels, view, scale, range } = layout;

  useEffect(() => {
    try {
      localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout));
    } catch {
      // Private browsing; the layout just isn't remembered.
    }
  }, [layout]);
  const togglePanel = (id: PanelId) => setLayout(l => ({ ...l, panels: { ...l.panels, [id]: !l.panels[id] } }));
  const setLayoutValue = (patch: Partial<Layout>) => setLayout(l => ({ ...l, ...patch }));

  // The path so far, and where each number first appeared (to spot a repeat).
  const [path, setPath] = useState<bigint[]>([start]);
  const seenAt = useRef(new Map<bigint, number>([[start, 0]]));
  const [stopped, setStopped] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const pathRef = useRef<HTMLOListElement>(null);

  const resetPath = (n: bigint) => {
    setPath([n]);
    seenAt.current = new Map([[n, 0]]);
    setStopped(false);
    setPlaying(false);
  };

  const explorerRef = useRef<HTMLElement>(null);
  const choose = (n: bigint, r: RuleKind = rule) => {
    if (view === 'starts') setLayoutValue({ view: 'path' });
    setStart(n);
    setRule(r);
    setStartDraft(formatNumber(n));
    resetPath(n);
  };

  useEffect(() => writeUrl(start, rule), [start, rule]);

  const outcome: Outcome | null = stopped
    ? { kind: 'limit', steps: path.length - 1 }
    : outcomeOf(path);
  const finished = outcome !== null;
  const t = path.length - 1;

  // Badges: a run that reaches 1, 27 followed all the way down, a loop among the negatives.
  const outcomeKind = outcome?.kind;
  useEffect(() => {
    if (outcomeKind === 'one') markExplored('collatz:run', ...(start === 27n && rule === 'standard' ? ['collatz:27' as const] : []));
    if (outcomeKind === 'cycle' && start < 0n) markExplored('collatz:run', 'collatz:negative-loop');
  }, [outcomeKind, start, rule]);
  const current = path[t];

  const advance = (n = 1) => {
    if (finished) return;
    const out = path.slice();
    let done = false;
    for (let i = 0; i < n && !done; i++) {
      const m = next(out[out.length - 1], rule);
      if (!seenAt.current.has(m)) seenAt.current.set(m, out.length);
      out.push(m);
      if (outcomeOf(out, seenAt.current)) done = true;
      else if (out.length - 1 >= MAX_STEPS) {
        setStopped(true);
        done = true;
      }
    }
    setPath(out);
    if (done) setPlaying(false);
  };

  const back = () => {
    setPlaying(false);
    if (path.length < 2) return;
    const last = path[path.length - 1];
    if (seenAt.current.get(last) === path.length - 1) seenAt.current.delete(last);
    setPath(path.slice(0, -1));
    setStopped(false);
  };

  const skip = () => {
    setPlaying(false);
    const run = runToEnd(start, rule);
    seenAt.current = new Map();
    run.path.forEach((n, i) => {
      if (!seenAt.current.has(n)) seenAt.current.set(n, i);
    });
    setPath(run.path);
    setStopped(run.outcome.kind === 'limit');
  };

  // Playback.
  useEffect(() => {
    if (!playing) return;
    const perSecond = SPEEDS[speed][1];
    const interval = Math.max(1000 / perSecond, 16);
    const perTick = Math.max(1, Math.round(perSecond * interval / 1000));
    const id = window.setInterval(() => advance(perTick), interval);
    return () => window.clearInterval(id);
  });

  // Keep the newest number in view.
  useLayoutEffect(() => {
    const list = pathRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [path, view]);

  const top = peak(path);
  const drop = dropsBelow(path);
  const cycle = outcome?.kind === 'cycle' ? { start: outcome.start, period: outcome.period } : null;
  const firstShown = Math.max(0, path.length - PATH_SHOWN);
  const nextRule = finished ? null : isEven(current) ? 'even' : 'odd';

  // ---- Text -------------------------------------------------------------
  const status = outcome?.kind === 'one'
    ? `Reached 1 after ${plural(t, 'step')}.`
    : outcome?.kind === 'cycle'
      ? `Step ${fmt(t)} is ${formatNumber(current)} again, the same number as step ${fmt(outcome.start)}, so the path goes around forever.`
      : outcome?.kind === 'limit'
        ? `Stopped after ${plural(t, 'step')} without reaching 1 or repeating.`
        : `Step ${fmt(t)}: ${formatNumber(current)} is ${isEven(current) ? 'even, so next comes half of it' : `odd, so next comes ${rule === 'shortcut' ? `(3 × ${formatNumber(current)} + 1)/2` : `3 × ${formatNumber(current)} + 1`}`}.`;

  const verdict = outcome?.kind === 'one'
    ? {
      kind: 'halt',
      label: 'Reaches 1',
      text: `after ${plural(t, 'step')}. The highest number is ${formatNumber(top.value)}, at step ${fmt(top.step)}.`
        + (drop !== null && drop < t
          ? ` It first drops below ${formatNumber(start)} at step ${fmt(drop)}; from there on it follows the path of a smaller start.`
          : ''),
    }
    : outcome?.kind === 'cycle'
      ? {
        kind: 'cycle',
        label: 'Never reaches 1',
        text: outcome.period === 1
          ? `${formatNumber(current)} goes to itself, forever.`
          : `From step ${fmt(outcome.start)} it goes around a cycle of ${plural(outcome.period, 'number')}, forever.`,
      }
      : outcome?.kind === 'limit'
        ? { kind: 'unknown', label: 'No answer yet', text: `after ${plural(t, 'step')}.` }
        : null;

  const ruleSummary = rule === 'shortcut' ? 'odd n → (3n + 1)/2, the shortcut' : 'odd n → 3n + 1';
  const displaySummary = view === 'starts'
    ? `Every start up to ${fmt(range)}`
    : view === 'path' ? 'Path' : `Chart · ${scale === 'log' ? 'log scale' : 'linear scale'}`;
  const preset = rule === 'standard' && view !== 'starts' ? PRESETS.find(p => p.start === start) : undefined;
  const draftValue = parseStart(startDraft);
  const draftError = startDraft.trim() === '' || inBounds(draftValue)
    ? null
    : draftValue === null ? 'Type a whole number.' : 'Use a number between −1,000,000 and 1,000,000.';

  /** Run one of the starts from the text below, and bring the explorer into view. */
  const tryStart = (n: bigint) => {
    choose(n, 'standard');
    explorerRef.current?.scrollIntoView?.({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <main id="main" className="lesson-page tag-page collatz-page">
      <p className="eyebrow">Computing in the Small · Lesson 1</p>
      <h1>The Collatz Problem</h1>
      <p className="lesson-lead">
        Pick a whole number. If it is even, divide it by 2. If it is odd, multiply it by 3 and add 1. Repeat. Every
        number anyone has ever tried ends up at 1, but nobody can prove that every number does. This is the{' '}
        <strong>3N+1 problem</strong>,{' '}
        <Cite to="lagariasOverview">posed by Lothar Collatz in the 1930s</Cite> and still unsolved.
      </p>

      <section className="tag-explorer" aria-labelledby="explorer-heading" ref={explorerRef}>
        <h2 id="explorer-heading" className="visually-hidden">Explorer</h2>

        <p className="collatz-intro">Here are some sample values to try. See if you can see a pattern.</p>
        <div className="tag-presets collatz-starts-row" role="group" aria-label="Starting number">
          <button
            type="button"
            className="btn-theme tag-preset"
            aria-pressed={view === 'starts'}
            onClick={() => setLayoutValue({ view: 'starts' })}
          >
            Every start
          </button>
          {PRESETS.map(p => (
            <button
              key={p.start.toString()}
              type="button"
              className="btn-theme tag-preset"
              aria-pressed={preset?.start === p.start}
              onClick={() => choose(p.start, 'standard')}
            >
              {formatNumber(p.start)}
            </button>
          ))}
          <span className="collatz-own">
            <label htmlFor="collatz-start">Your number</label>
            <input
              id="collatz-start"
              type="text"
              inputMode="numeric"
              spellCheck={false}
              autoComplete="off"
              value={startDraft}
              aria-invalid={draftError !== null}
              aria-describedby={draftError ? 'collatz-start-error' : undefined}
              onFocus={() => { if (view === 'starts') setLayoutValue({ view: 'path' }); }}
              onChange={e => {
                setStartDraft(e.target.value);
                const n = parseStart(e.target.value);
                if (inBounds(n)) {
                  setStart(n);
                  resetPath(n);
                }
              }}
              onBlur={() => { if (draftError) setStartDraft(formatNumber(start)); }}
            />
          </span>
        </div>
        {draftError && <p className="tag-hint collatz-error" id="collatz-start-error" role="alert">{draftError}</p>}
        <p className="tag-blurb">
          {view === 'starts'
            ? `How many steps each start from 1 to ${fmt(range)} takes. Click a dot to select it, then press Run.`
            : preset
              ? <><span className="tag-kind kind-halt">Reaches 1</span> {preset.blurb}</>
              : `Your own start, ${formatNumber(start)}. Share it by copying the address bar.`}
        </p>

        <figure className="tag-figure">
          <section className={`tag-display${panels.display ? '' : ' collapsed'}`} aria-label="Display settings">
            <div id="collatz-display-body" className="tag-display-body" hidden={!panels.display}>
              <fieldset className="tag-tool">
                <legend className="tag-tool-label">Show</legend>
                {([['path', 'Path'], ['chart', 'Chart']] as const).map(([id, name]) => (
                  <label key={id} className="tag-inline">
                    <input type="radio" name="collatz-view" checked={view === id} onChange={() => setLayoutValue({ view: id })} />
                    {name}
                  </label>
                ))}
              </fieldset>
              {view === 'chart' && (
                <fieldset className="tag-tool">
                  <legend className="tag-tool-label">Scale</legend>
                  {([['linear', 'Linear'], ['log', 'Logarithmic']] as const).map(([id, name]) => (
                    <label key={id} className="tag-inline">
                      <input type="radio" name="collatz-scale" checked={scale === id} onChange={() => setLayoutValue({ scale: id })} />
                      {name}
                    </label>
                  ))}
                </fieldset>
              )}
              {view === 'starts' && (
                <div className="tag-tool">
                  <label className="tag-inline">
                    <span className="tag-tool-label">Up to</span>
                    <select value={range} onChange={e => setLayoutValue({ range: Number(e.target.value) })}>
                      {RANGES.map(r => <option key={r} value={r}>{fmt(r)}</option>)}
                    </select>
                  </label>
                </div>
              )}
            </div>
            <button
              type="button"
              className="tag-display-toggle"
              aria-expanded={panels.display}
              aria-controls="collatz-display-body"
              onClick={() => togglePanel('display')}
            >
              <span>Display settings</span>
              {!panels.display && <span className="tag-panel-summary">{displaySummary}</span>}
              <span className="tag-chevron" aria-hidden="true" />
            </button>
          </section>

          <div className="tag-stage">
            <div className="collatz-view">
              {view === 'path' && (
                <ol className="collatz-path" ref={pathRef} aria-label="Path" start={firstShown} tabIndex={0}>
                  {path.slice(firstShown).map((n, k) => {
                    const i = firstShown + k;
                    const notes: string[] = [];
                    if (i === top.step && t > 0 && top.step > 0) notes.push('highest');
                    if (i === drop) notes.push(`below ${formatNumber(start)}`);
                    if (cycle && i === cycle.start && cycle.period > 0) notes.push('cycle starts');
                    if (cycle && i === t) notes.push(`same as step ${fmt(cycle.start)}`);
                    const classes = ['collatz-num', isEven(n) ? 'even' : 'odd'];
                    if (i === t) classes.push('current');
                    if (cycle && i >= cycle.start) classes.push('in-cycle');
                    if (i === drop) classes.push('drop');
                    if (i === top.step && top.step > 0) classes.push('peak');
                    return (
                      <li key={i} title={`Step ${fmt(i)}`}>
                        <span className="visually-hidden">Step {fmt(i)}: </span>
                        <span className={classes.join(' ')}>{formatNumber(n)}</span>
                        <span className="visually-hidden">, {isEven(n) ? 'even' : 'odd'}{notes.length > 0 ? ',' : '.'} </span>
                        {notes.length > 0 && <span className="collatz-note">{notes.join(' · ')}</span>}
                      </li>
                    );
                  })}
                </ol>
              )}
              {view === 'chart' && (
                <PathChart path={path} scale={scale} peakStep={top.step} cycle={cycle} dropStep={drop} />
              )}
              {view === 'starts' && (
                <StartsChart range={range} rule={rule} start={start} onPick={n => choose(n)} />
              )}
            </div>

            {view !== 'starts' && <div className="tag-table">
              <table>
                <caption>Next number</caption>
                <tbody>
                  <tr className={nextRule === 'even' ? 'active' : undefined}>
                    <th scope="row"><span className="collatz-num even">n even</span></th>
                    <td aria-hidden="true">→</td>
                    <td><Frac top="n" /></td>
                  </tr>
                  <tr className={nextRule === 'odd' ? 'active' : undefined}>
                    <th scope="row"><span className="collatz-num odd">n odd</span></th>
                    <td aria-hidden="true">→</td>
                    <td>{rule === 'shortcut' ? <Frac top="3n + 1" /> : <code>3n + 1</code>}</td>
                  </tr>
                </tbody>
              </table>
              <p className={`tag-stop${finished ? ' active' : ''}`}>Stops when sequence reaches 1 or repeats a number.</p>
            </div>}
          </div>

          <div className="tag-controls">
            <button type="button" className="btn-theme primary" disabled={finished} onClick={() => advance(1)}>Step</button>
            <button type="button" className="btn-theme" disabled={finished} aria-pressed={playing} onClick={() => setPlaying(p => !p)}>
              {playing ? 'Pause' : 'Play'}
            </button>
            <button type="button" className="btn-theme" disabled={path.length < 2} onClick={back}>Back</button>
            <button type="button" className="btn-theme" disabled={path.length < 2} onClick={() => resetPath(start)}>Reset</button>
            <label className="tag-speed">
              Speed{' '}
              <select value={speed} onChange={e => setSpeed(Number(e.target.value))}>
                {SPEEDS.map(([name], i) => <option key={name} value={i}>{name}</option>)}
              </select>
            </label>
            <span className="tag-controls-gap" />
            <button type="button" className="btn-theme" disabled={finished} onClick={skip}>Skip to the end</button>
          </div>
          {/* While playing, the status changes too fast to read out; the result is announced when it stops. */}
          <p className="tag-status" role="status" aria-live={playing ? 'off' : 'polite'}>{status}</p>
          {verdict && (
            <div className={`tag-verdict kind-${verdict.kind}`} aria-live="polite">
              <span className={`tag-kind kind-${verdict.kind}`}>{verdict.label}</span>
              <span>{verdict.text}</span>
            </div>
          )}
          {view === 'path' && (
            <figcaption>
              Each number is <span className="collatz-num even">even</span> or <span className="collatz-num odd">odd</span>;
              hover over one to see its step.
              {firstShown > 0 && ` Only the latest ${fmt(PATH_SHOWN)} numbers are shown.`}
            </figcaption>
          )}
        </figure>

        <section className={`tag-panel${panels.rule ? '' : ' collapsed'}`} aria-label="Rule settings">
          <div className="tag-panel-head">
            <span className="tag-panel-title">Rule</span>
            <span className="tag-panel-summary">{ruleSummary}</span>
            <button
              type="button"
              className="tag-panel-toggle"
              aria-expanded={panels.rule}
              aria-controls="collatz-rule-body"
              aria-label="Rule details"
              onClick={() => togglePanel('rule')}
            >
              <span aria-hidden="true">{panels.rule ? 'Hide' : 'Edit'}</span>
              <span className="tag-chevron" aria-hidden="true" />
            </button>
          </div>
          <div id="collatz-rule-body" className="tag-panel-body" hidden={!panels.rule}>
            <div className="tag-panel-col">
              <fieldset className="tag-field collatz-rule-choice">
                <legend>Even numbers go to <Frac top="n" />. Odd numbers go to</legend>
                <label className="tag-inline">
                  <input type="radio" name="collatz-rule" checked={rule === 'standard'} onChange={() => choose(start, 'standard')} />
                  <code>3n + 1</code>
                </label>
                <label className="tag-inline">
                  <input
                    type="radio"
                    name="collatz-rule"
                    aria-label="(3n + 1)/2, the shortcut"
                    checked={rule === 'shortcut'}
                    onChange={() => choose(start, 'shortcut')}
                  />
                  <span aria-hidden="true"><Frac top="3n + 1" />, the shortcut</span>
                </label>
              </fieldset>
              <p className="tag-hint">
                3n + 1 is always even, so the shortcut takes the halving step that must come next at the same time.
              </p>
            </div>
            <div className="tag-panel-col">
              <div className="tag-tries">
                <p className="tag-hint">
                  Starts that take more steps than any smaller start (<Oeis id="A006877" />):
                </p>
                <ul>
                  {RECORD_RUNS.map(({ n, steps, top: high }) => (
                    <li key={n.toString()}>
                      <button type="button" className="btn-theme tag-small" onClick={() => choose(n, 'standard')}>
                        {formatNumber(n)}
                      </button>{' '}
                      {plural(steps, 'step')}, up to {formatNumber(high)}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>
      </section>

      <section className="tag-about" aria-labelledby="pattern-heading">
        <h2 id="pattern-heading">Pattern and randomness</h2>
        <p>
          Count the steps each start takes to reach 1 and you get 0, 1, 7, 2, 5, 8, 16, 3, 19, … (<Oeis id="A006577" />;{' '}
          <Oeis id="A008908" /> counts the numbers in the path, one more). Choose <strong>Every start</strong> above the
          display to plot thousands of them at once. The result is a frustrating mix of pattern and
          randomness: clear streaks and bands, but no formula anyone has found (see{' '}
          <Cite to="mathworld">MathWorld</Cite> for more pictures).
        </p>
        <p>
          Some small starts go a very long way. 27 takes 111 steps and climbs as high as 9,232 before it falls to 1 (its
          path is <Oeis id="A008884" />). The starts that need more steps than every smaller one, 1, 2, 3, 6, 7, 9, 18,
          25, 27, 54, 73, 97, …, are <Oeis id="A006877" />, and the highest number in each path is{' '}
          <Oeis id="A025586" />.
        </p>

        <h2>Up by three, down by two</h2>
        <p>
          Halving makes a number half as big, and 3n + 1 makes it about three times as big. So if every number
          eventually reaches 1, halving had better happen more often than tripling. It does on average: 3n + 1 always
          turns an odd number into an even one, so every tripling is followed by at least one halving, and often more.
        </p>
        <p>
          Because the halving after 3n + 1 is certain, many people combine the two steps into one shortcut:
          an odd n goes straight to <Frac top="3n + 1" /> (<Oeis id="A014682" />, while the plain rule is{' '}
          <Oeis id="A006370" />). Switch to the shortcut in the Rule panel to see the same paths with those steps
          merged. The shortcut is also what the <a href="/computing/tag-systems/?preset=collatz">Collatz tag system</a>{' '}
          in the next lesson computes, using nothing but strings of letters.
        </p>

        <h2>Going negative</h2>
        <p>
          The above discussion concentrates on positive integers. Try to see what happens when you put in 0 or a
          negative value. Negative numbers are even or odd just like their positive versions.
        </p>
        <div className="tag-presets" role="group" aria-label="Zero and negative starts">
          {NEGATIVE_STARTS.map(n => (
            <button key={n.toString()} type="button" className="btn-theme tag-preset" onClick={() => tryStart(n)}>
              {formatNumber(n)}
            </button>
          ))}
        </div>
        <details className="collatz-reveal">
          <summary>Show the loops</summary>
          <p>Including 0, these are all the loops anyone has found among the whole numbers:</p>
          <ul className="collatz-list collatz-cycles">
            {KNOWN_CYCLES.map(c => (
              <li key={c.id}><Chain numbers={cycleFrom(c.start, 'standard')} /></li>
            ))}
          </ul>
          <p>
            Nobody has proved that there are no other loops, among negative or positive numbers. Even whether there
            are only finitely many is one of the open questions in{' '}
            <Cite to="lagariasOverview">Lagarias's overview</Cite> of the problem.
          </p>
        </details>

        <h2>So what's the answer?</h2>
        <p>
          Nobody knows. Computers have checked every start below 2<sup>71</sup>, about 2.4 billion trillion, and all
          of them reach 1 (<Cite to="barina">Barina, 2025</Cite>). But checking examples, however many, is not a proof,
          and a single start that climbs forever or finds a new loop would settle it the other way. Hundreds of papers
          and several books have attacked the problem; Jeffrey Lagarias has collected them in two annotated
          bibliographies (<Cite to="lagariasBib1">1963–1999</Cite> and <Cite to="lagariasBib2">2000–2009</Cite>).
        </p>
        <p>
          Something stronger is known about rules <em>like</em> this one. Stuart Kurtz and Janos Simon{' '}
          <Cite to="kurtzSimon">proved</Cite> that for generalized Collatz rules, which split numbers by their remainder
          and multiply and add differently for each, there is no method that decides whether every start reaches 1.
          Such rules can imitate any computer, the same idea behind the next two lessons.
        </p>
      </section>

      <section className="tag-sources" aria-labelledby="sources-heading">
        <h2 id="sources-heading">References</h2>
        <ReferenceList />
      </section>

      <p className="tag-back">
        <a href="/computing/tag-systems/">Next: Tag Systems</a> · <a href="/computing/">Back to all lessons</a>
      </p>
    </main>
  );
};

export default Collatz;
