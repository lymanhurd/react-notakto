import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import '../../shared/theme.css';
import '../lesson.css';
import '../tag-systems/tag.css';
import './tm.css';
import {
  MAX_RUN, MAX_STATES, PRESETS, RECORDS, START, type Bit, type Config, type Machine, type Move, type Outcome, type PresetKind,
  Runner, configKey, configRunsAway, parseCode, presetMachine, randomMachine, readAt, recordFor, resize, ruleIndex,
  sameMachine, stateName, step, toCode, validate,
} from './logic';
import { Cite, ReferenceList } from './references';

/** Step by step keeps every tape, so it stops after this many steps (Skip to the end goes much further). */
const MAX_HISTORY = 10_000;
/** The step list shows this many of the latest rows. */
const LIST_ROWS = 40;
/** The picture shows at most this many of the latest steps, and this many cells across. */
const PICTURE_ROWS = 500;
const PICTURE_COLS = 300;
/** Squares in the picture are as big as fit across, between these sizes in pixels; the head's state is written in them from LETTER_CELL up. */
const PICTURE_CELL_MAX = 20;
const PICTURE_CELL_MIN = 5;
const LETTER_CELL = 11;
/** The chart of 1s puts steps at most this many pixels apart, and dots its points while they are at least this far apart. */
const CHART_GAP = 24;
const CHART_DOT_GAP = 9;
/** Steps per second for each playback speed. */
const SPEEDS = [['Slow', 1], ['Medium', 4], ['Fast', 20], ['Fastest', 300]] as const;
/** Skip to the end takes this many steps between screen updates. */
const CHUNK = 2_000_000;

const KIND_LABEL: Record<PresetKind, string> = { record: 'Record', never: 'Never halts' };

const fmt = (n: number) => n.toLocaleString('en-US');
const plural = (n: number, word: string, words = `${word}s`) => `${fmt(n)} ${n === 1 ? word : words}`;
const ones = (n: number) => plural(n, '1', '1s');
const moveWord = (m: Move) => (m === 'R' ? 'right' : 'left');
const stateWord = (s: number) => (s === 0 ? 'Z (halt)' : `state ${stateName(s)}`);

const PRESET_DEFAULT = PRESETS.find(p => p.id === 'bb2')!;

function machineFromUrl(): Machine {
  const q = new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search);
  const code = q.get('machine');
  if (code) {
    const parsed = parseCode(code);
    if ('machine' in parsed) return parsed.machine;
  }
  return presetMachine(PRESETS.find(p => p.id === q.get('preset')) ?? PRESET_DEFAULT);
}

function writeUrl(m: Machine) {
  const preset = PRESETS.find(p => sameMachine(presetMachine(p), m));
  const q = new URLSearchParams();
  if (preset) q.set('preset', preset.id);
  else q.set('machine', toCode(m));
  try {
    window.history.replaceState(null, '', `${window.location.pathname}?${q}`);
  } catch {
    // Not available in some test environments; the page works without it.
  }
}

/** Display choices, remembered between visits on this device. */
type View = 'tape' | 'picture';
interface Layout {
  view: View;
  display: boolean;
  rule: boolean;
}
const LAYOUT_KEY = 'tm-layout-v1';
const DEFAULT_LAYOUT: Layout = { view: 'tape', display: true, rule: true };

function loadLayout(): Layout {
  try {
    return { ...DEFAULT_LAYOUT, ...(JSON.parse(localStorage.getItem(LAYOUT_KEY) ?? '{}') as Partial<Layout>) };
  } catch {
    return DEFAULT_LAYOUT;
  }
}

/** A tape in words for screen readers: "1 1 [0] 1", with the head's cell in brackets (1 is black, 0 white). */
function tapeWords(c: Config, from: number, to: number): string {
  const cells: string[] = [];
  for (let p = from; p <= to; p++) {
    const b = String(readAt(c, p));
    cells.push(p === c.pos ? `[${b}]` : b);
  }
  return cells.join(' ');
}

/** One row of the step list in words. */
function rowText(i: number, c: Config, m: Machine, from: number, to: number): string {
  const tape = `tape ${tapeWords(c, from, to)}, the head on the cell in brackets`;
  if (i === 0 || c.via === null) return `Start: state A, ${tape}.`;
  const r = m.rules[c.via];
  const s = stateName(Math.floor(c.via / 2) + 1);
  return `Step ${fmt(i)}: state ${s} read ${c.via % 2}, wrote ${r.write}, moved ${moveWord(r.move)}, now ${c.state === 0 ? 'halted' : `in ${stateWord(c.state)}`}; ${tape}; ${ones(c.ones)} on the tape.`;
}

function drawPicture(
  canvas: HTMLCanvasElement, rows: Config[], from: number, width: number, cell: number, colors: { one: string; zero: string; head: string },
) {
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return;
  ctx.fillStyle = colors.zero;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const letters = cell >= LETTER_CELL;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.round(cell * 0.72)}px ui-monospace, Menlo, Consolas, monospace`;
  rows.forEach((c, y) => {
    ctx.fillStyle = colors.one;
    for (let p = Math.max(from, c.lo); p < c.lo + c.tape.length && p - from < width; p++) {
      if (c.tape[p - c.lo] === '1') ctx.fillRect((p - from) * cell, y * cell, cell, cell);
    }
    const x = c.pos - from;
    if (x < 0 || x >= width) return;
    // The head: an outline, and the state's letter in white on black or black on white.
    const lw = Math.max(1, Math.round(cell / 7));
    ctx.strokeStyle = colors.head;
    ctx.lineWidth = lw;
    ctx.strokeRect(x * cell + lw / 2, y * cell + lw / 2, cell - lw, cell - lw);
    if (letters) {
      ctx.fillStyle = readAt(c, c.pos) ? colors.zero : colors.one;
      ctx.fillText(stateName(c.state), (x + 0.5) * cell, (y + 0.55) * cell);
    }
  });
}

/**
 * Plot the 1s on the tape against the step, as a small line chart. Draws in real pixels, so a
 * short run stays narrow (at most CHART_GAP pixels per step) and its points can be dotted.
 */
const OnesChart = ({ points, done, every }: { points: [number, number][]; done: string; every: number }) => {
  const wrapRef = useRef<HTMLElement>(null);
  const [available, setAvailable] = useState(1000);
  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => setAvailable(el.clientWidth || 1000);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const H = 160;
  const PAD = 10;
  const BOTTOM = 22;
  const max = Math.max(1, ...points.map(p => p[1]));
  const lastStep = Math.max(1, points[points.length - 1][0]);
  const LEFT = 10 + 8 * fmt(max).length;
  const plotWidth = Math.max(40, Math.min(available - LEFT - PAD - 2, lastStep * CHART_GAP));
  const W = LEFT + plotWidth + PAD;
  const x = (step: number) => LEFT + (step / lastStep) * plotWidth;
  const y = (n: number) => H - BOTTOM - (n / max) * (H - BOTTOM - PAD);
  const coords = points.map(([st, n]) => [x(st), y(n)] as const);
  const dots = points.length > 1 && plotWidth / (points.length - 1) >= CHART_DOT_GAP;
  const peak = points.reduce((best, p) => (p[1] > best[1] ? p : best), points[0]);
  const most = every > 1
    ? `the most among points taken every ${fmt(every)} steps was ${fmt(max)}, at step ${fmt(peak[0])}`
    : `the most was ${fmt(max)}, first reached at step ${fmt(peak[0])}`;
  const label = `Chart of the 1s on the tape over ${plural(lastStep, 'step')}: ${most}, and ${done}.`;
  return (
    <figure className="tag-chart tm-chart" ref={wrapRef}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={label}>
        <line className="tag-chart-axis" x1={LEFT} x2={LEFT} y1={PAD} y2={H - BOTTOM} />
        <line className="tag-chart-axis" x1={LEFT} x2={W - PAD} y1={H - BOTTOM} y2={H - BOTTOM} />
        <text className="tag-chart-label" x={LEFT - 4} y={PAD + 4} textAnchor="end">{fmt(max)}</text>
        <text className="tag-chart-label" x={LEFT - 4} y={H - BOTTOM + 4} textAnchor="end">0</text>
        <text className="tag-chart-label" x={LEFT} y={H - 6} textAnchor="start">step 0</text>
        <text className="tag-chart-label" x={W - PAD} y={H - 6} textAnchor="end">{fmt(lastStep)}</text>
        <polyline points={coords.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(' ')} fill="none" stroke="currentColor" strokeWidth="1.5" />
        {dots && coords.map(([px, py], i) => <circle key={i} cx={px} cy={py} r={3} fill="currentColor" />)}
      </svg>
      <figcaption>
        1s on the tape {every > 1 ? `every ${fmt(every)} steps` : 'at each step'}, over {plural(lastStep, 'step')}: {most}, and {done}.
      </figcaption>
    </figure>
  );
};

/** One tape as black (1) and white (0) squares, with the state's letter in the head's square. */
const TapeRow = ({ c, from, to }: { c: Config; from: number; to: number }) => {
  const cells = [];
  for (let p = from; p <= to; p++) {
    const b = readAt(c, p);
    const classes = ['tag-cell', 'tm-cell', b ? 'tm-black' : 'tm-white'];
    if (p === c.pos) classes.push('tm-head');
    cells.push(<span key={p} className={classes.join(' ')}>{p === c.pos ? stateName(c.state) : ''}</span>);
  }
  return <span className="tag-cells">{cells}</span>;
};

type TraceEnd = { kind: 'halt' } | { kind: 'cycle'; start: number; shift: number } | { kind: 'away'; dir: Move } | { kind: 'full' } | null;

const TuringMachines = () => {
  const [machine, setMachine] = useState(machineFromUrl);
  const [codeDraft, setCodeDraft] = useState(() => toCode(machine));
  const [codeError, setCodeError] = useState<string | null>(null);
  const [layout, setLayout] = useState(loadLayout);
  const { view } = layout;

  useEffect(() => {
    try {
      localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout));
    } catch {
      // Private browsing; the layout just isn't remembered.
    }
  }, [layout]);
  const setLayoutValue = (patch: Partial<Layout>) => setLayout(l => ({ ...l, ...patch }));

  const errors = useMemo(() => validate(machine), [machine]);
  const valid = errors.length === 0;
  const preset = PRESETS.find(p => sameMachine(presetMachine(p), machine));
  const record = recordFor(machine.states);

  // Step by step: every snapshot so far, and where each pattern first appeared (to spot a repeat).
  const [history, setHistory] = useState<Config[]>([START]);
  const seen = useRef(new Map<string, number>([[configKey(START), 0]]));
  const [end, setEnd] = useState<TraceEnd>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  // Skip to the end.
  const [runner, setRunner] = useState<Runner | null>(null);
  const [runOutcome, setRunOutcome] = useState<Outcome | null>(null);
  const [runTick, setRunTick] = useState(0);
  const [runPaused, setRunPaused] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const pictureRef = useRef<HTMLDivElement>(null);

  const resetTrace = () => {
    setHistory([START]);
    seen.current = new Map([[configKey(START), 0]]);
    setEnd(null);
    setPlaying(false);
    setRunner(null);
    setRunOutcome(null);
    setRunPaused(false);
  };

  const apply = (m: Machine, fromCode = false) => {
    setMachine(m);
    if (!fromCode) {
      setCodeDraft(toCode(m));
      setCodeError(null);
    }
    resetTrace();
  };

  useEffect(() => writeUrl(machine), [machine]);

  const current = history[history.length - 1];
  const t = history.length - 1;
  const halted = current.state === 0;
  const finished = !valid || halted || !!end;

  /** Take n steps (fewer if the run ends). */
  const commit = (n: number) => {
    const out = history.slice();
    let done: TraceEnd = null;
    for (let i = 0; i < n; i++) {
      const next = step(machine, out[out.length - 1]);
      if (!next) break;
      if (out.length > MAX_HISTORY) {
        done = { kind: 'full' };
        break;
      }
      out.push(next);
      if (next.state === 0) {
        done = { kind: 'halt' };
        break;
      }
      const key = configKey(next);
      const before = seen.current.get(key);
      if (before !== undefined) {
        const was = out[before];
        const firstOne = (c: Config) => (c.tape.indexOf('1') < 0 ? c.pos : c.lo + c.tape.indexOf('1'));
        done = { kind: 'cycle', start: before, shift: firstOne(next) - firstOne(was) };
        break;
      }
      seen.current.set(key, out.length - 1);
      const away = configRunsAway(machine, next);
      if (away) {
        done = { kind: 'away', dir: away };
        break;
      }
    }
    setHistory(out);
    if (done) {
      setEnd(done);
      setPlaying(false);
    }
  };

  /** Stepping again after Skip to the end ran ahead: drop its result, so the counts follow the trace. */
  const dropRun = () => {
    if (runner && runner.steps > t) {
      setRunner(null);
      setRunOutcome(null);
      setRunPaused(false);
    }
  };

  const advance = (n = 1) => {
    if (!finished) commit(n);
  };

  const back = () => {
    setPlaying(false);
    if (history.length < 2) return;
    const last = history[history.length - 1];
    const key = configKey(last);
    if (seen.current.get(key) === history.length - 1) seen.current.delete(key);
    setHistory(history.slice(0, -1));
    setEnd(null);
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

  // Once Skip to the end halts within reach, fill in the step list and picture up to it too.
  const fillTo = useRef<(outcome: Outcome) => void>(() => {});
  useEffect(() => {
    fillTo.current = (outcome: Outcome) => {
      if (outcome.kind === 'halt' && outcome.steps <= MAX_HISTORY && outcome.steps > t && !end) commit(outcome.steps - t);
    };
  });

  // Skip to the end, a chunk at a time so the page stays responsive.
  useEffect(() => {
    if (!runner || runOutcome || runPaused) return;
    const id = window.setTimeout(() => {
      const outcome = runner.advance(CHUNK);
      if (outcome) {
        setRunOutcome(outcome);
        fillTo.current(outcome);
      }
      setRunTick(n => n + 1);
    }, 0);
    return () => window.clearTimeout(id);
  }, [runner, runOutcome, runPaused, runTick]);

  const startRun = () => {
    if (!valid) return;
    setPlaying(false);
    setRunOutcome(null);
    setRunPaused(false);
    setRunner(new Runner(machine, current, t, history.map(c => c.ones)));
  };

  // Keep the newest row in view.
  useLayoutEffect(() => {
    const picture = pictureRef.current;
    if (picture) picture.scrollTop = picture.scrollHeight;
    const list = listRef.current;
    if (!list) return;
    list.scrollTop = list.scrollHeight;
    const head = list.lastElementChild?.querySelector<HTMLElement>('.tm-head');
    if (head && (head.offsetLeft < list.scrollLeft + 60 || head.offsetLeft > list.scrollLeft + list.clientWidth - 60)) {
      list.scrollLeft = Math.max(0, head.offsetLeft - list.clientWidth / 2);
    }
  }, [history, view]);

  // ---- Step list ------------------------------------------------------------------
  const firstListed = Math.max(0, history.length - LIST_ROWS);
  const listed = history.slice(firstListed);
  /** The cells every listed row shows: all the cells visited, plus one blank on each side. */
  const span = (rows: Config[]) => rows.reduce(
    ([lo, hi], c) => [Math.min(lo, c.lo, c.pos), Math.max(hi, c.lo + c.tape.length - 1, c.pos)],
    [0, 0],
  );
  const [listFrom, listTo] = span(listed);
  /** The rule the machine is about to use, or the one that halted it. */
  const activeRule = halted ? current.via : valid ? ruleIndex(current.state, readAt(current, current.pos)) : null;

  // ---- Picture ----------------------------------------------------------------------
  const firstRow = Math.max(0, history.length - PICTURE_ROWS);
  const pictureRows = history.slice(firstRow);
  const [picFrom, picToFull] = span(pictureRows);
  const pictureWidth = Math.min(picToFull - picFrom + 1, PICTURE_COLS);
  /** Room across the picture, so the squares can be as big as fit. */
  const [pictureRoom, setPictureRoom] = useState(800);
  useLayoutEffect(() => {
    const el = pictureRef.current;
    if (!el) return;
    const measure = () => setPictureRoom(el.clientWidth - 22 || 800);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [view]);
  const cell = Math.max(PICTURE_CELL_MIN, Math.min(PICTURE_CELL_MAX, Math.floor(pictureRoom / pictureWidth)));

  useEffect(() => {
    if (view !== 'picture' || !canvasRef.current) return;
    const css = getComputedStyle(canvasRef.current);
    drawPicture(canvasRef.current, pictureRows, picFrom, pictureWidth, cell, {
      one: css.getPropertyValue('--tm-one').trim() || '#111111',
      zero: css.getPropertyValue('--tm-zero').trim() || '#ffffff',
      head: css.getPropertyValue('--tm-head-mark').trim() || '#d55e00',
    });
  });

  /** Skip to the end has gone past the step-by-step trace, so the counts come from it. */
  const skipped = !!runner && runner.steps > t;

  // ---- Text -------------------------------------------------------------------------
  const lastRule = current.via !== null ? machine.rules[current.via] : null;
  const lastDid = lastRule && current.via !== null
    ? `In state ${stateName(Math.floor(current.via / 2) + 1)} reading ${current.via % 2}, it wrote ${lastRule.write} and moved ${moveWord(lastRule.move)}`
    : '';
  const status = !valid
    ? 'Fix the problems in the rule table to run this machine.'
    : halted
      ? `Halted after ${plural(t, 'step')}, with ${ones(current.ones)} on the tape. ${lastDid}, then went to Z (halt).`
      : end?.kind === 'cycle'
        ? `Step ${fmt(t)} repeats step ${fmt(end.start)}${end.shift ? `, shifted ${plural(Math.abs(end.shift), 'cell')} ${end.shift > 0 ? 'right' : 'left'}` : ''}, so the machine repeats forever and never halts.`
        : end?.kind === 'away'
          ? `Step ${fmt(t)}: the head is moving ${moveWord(end.dir)} into blank tape, and the rules for reading 0 keep it going that way forever. It never halts.`
          : end?.kind === 'full'
            ? `Step by step stops at ${fmt(t)} steps. Skip to the end keeps going.`
            : t === 0
              ? `Start: state A, on a tape of all 0s. Next: the row for state ${stateName(current.state)} reading ${readAt(current, current.pos)}.`
              : `Step ${fmt(t)}: ${lastDid}. Now in ${stateWord(current.state)}, reading ${readAt(current, current.pos)}. ${ones(current.ones)} on the tape.`;

  const verdict: { kind: 'halt' | 'never' | 'unknown'; text: string } | null = runOutcome
    ? runOutcome.kind === 'halt'
      ? {
        kind: 'halt',
        text: `Halts after ${plural(runOutcome.steps, 'step')}, leaving ${ones(runOutcome.ones)} on the tape.`
          + (record && runOutcome.steps === record.steps ? ` That is BB(${record.n}), the record for ${plural(record.n, 'state')}.` : '')
          + (record && runOutcome.ones === record.ones ? ` ${runOutcome.steps === record.steps ? 'And' : 'That is'} Σ(${record.n}) = ${fmt(record.ones)}, the most 1s any ${record.n}-state machine can leave.` : ''),
      }
      : runOutcome.kind === 'away'
        ? { kind: 'never', text: `Never halts: by step ${fmt(runOutcome.steps)} the head is moving ${moveWord(runOutcome.dir)} into blank tape, and its rules for reading 0 keep it going that way forever.` }
        : runOutcome.kind === 'record'
          ? {
            kind: 'never',
            text: `Never halts: it has run ${plural(runOutcome.steps, 'step')}, past BB(${machine.states}) = ${fmt(runOutcome.record)}, the most any ${machine.states}-state machine can run and still halt.`,
          }
          : { kind: 'unknown', text: `No answer: still running after ${plural(runOutcome.steps, 'step')}, with ${ones(runOutcome.ones)} on the tape. Nobody knows BB(6), so the page can't tell whether it will halt.` }
    : halted && t > 0
      ? { kind: 'halt', text: `Halts after ${plural(t, 'step')}, leaving ${ones(current.ones)} on the tape.` }
      : end?.kind === 'cycle' || end?.kind === 'away'
        ? { kind: 'never', text: 'Never halts.' }
        : null;

  const setRule = (i: number, patch: Partial<Machine['rules'][number]>) =>
    apply({ ...machine, rules: machine.rules.map((r, j) => (j === i ? { ...r, ...patch } : r)) });

  const displaySummary = view === 'tape' ? 'Tape at each step' : 'Picture';
  /** The next-state menu: A, B, ..., then Z (halt). */
  const stateOptions = [...Array.from({ length: Math.max(machine.states, ...machine.rules.map(r => r.next)) }, (_, s) => s + 1), 0];

  return (
    <main id="main" className="lesson-page tag-page tm-page">
      <p className="eyebrow">Computing in the Small · Lesson 4</p>
      <h1>Turing Machines and Busy Beavers</h1>
      <p className="lesson-lead">
        A <strong>Turing machine</strong> reads and writes symbols on a long tape, one cell at a time, following a
        small table of rules. Alan Turing invented it in <Cite to="turing">1936</Cite> as a model of anything a person
        could compute by following instructions. The <Cite to="churchTuring">Church–Turing thesis</Cite> says that
        any function that can be computed at all can be computed by a Turing machine.
      </p>
      <p className="tag-scope">
        Here we ask just one question about them, from Tibor <Cite to="rado">Radó</Cite> in 1962:{' '}
        <strong>what is the most 1s a Turing machine with n states can write before it halts?</strong> To keep things
        small, the tape holds only 0s and 1s (drawn as white and black squares) and starts as all 0s. The states are
        named with letters, A, B, C and so on, the machine starts in state A, and going to state Z means halt.
      </p>

      <section className="tag-explorer" aria-labelledby="explorer-heading">
        <h2 id="explorer-heading" className="visually-hidden">Explorer</h2>

        <div className="tag-presets" role="group" aria-label="Examples">
          {PRESETS.map(p => (
            <button
              key={p.id}
              type="button"
              className={`btn-theme tag-preset kind-${p.kind === 'record' ? 'halt' : 'grow'}`}
              aria-pressed={preset?.id === p.id}
              onClick={() => apply(presetMachine(p))}
            >
              {p.name}
            </button>
          ))}
        </div>
        <p className="tag-blurb">
          {preset
            ? <><span className={`tag-kind kind-${preset.kind === 'record' ? 'halt' : 'grow'}`}>{KIND_LABEL[preset.kind]}</span> {preset.blurb}</>
            : 'Your own machine. Share it by copying the address bar.'}
        </p>

        <figure className="tag-figure">
          <section className={`tag-display${layout.display ? '' : ' collapsed'}`} aria-label="Display settings">
            <div id="tm-display-body" className="tag-display-body" hidden={!layout.display}>
              <fieldset className="tag-tool">
                <legend className="tag-tool-label">Show</legend>
                <label className="tag-inline">
                  <input type="radio" name="tm-view" checked={view === 'tape'} onChange={() => setLayoutValue({ view: 'tape' })} />
                  Tape at each step
                </label>
                <label className="tag-inline">
                  <input type="radio" name="tm-view" checked={view === 'picture'} onChange={() => setLayoutValue({ view: 'picture' })} />
                  Picture
                </label>
              </fieldset>
            </div>
            <button
              type="button"
              className="tag-display-toggle"
              aria-expanded={layout.display}
              aria-controls="tm-display-body"
              onClick={() => setLayoutValue({ display: !layout.display })}
            >
              <span>Display settings</span>
              {!layout.display && <span className="tag-panel-summary">{displaySummary}</span>}
              <span className="tag-chevron" aria-hidden="true" />
            </button>
          </section>

          <div className="tag-stage tm-stage">
            {view === 'tape' ? (
              <ol className="tag-steps tm-steps" ref={listRef} aria-label="Tape at each step" tabIndex={0}>
                {listed.map((c, k) => {
                  const i = firstListed + k;
                  const inCycle = end?.kind === 'cycle' && i >= end.start;
                  return (
                    <li key={i} className={[i === t ? 'current' : '', inCycle ? 'in-cycle' : ''].filter(Boolean).join(' ') || undefined}>
                      <span className="visually-hidden">{rowText(i, c, machine, listFrom, listTo)}</span>
                      <span className="tag-step-number" aria-hidden="true">{fmt(i)}</span>
                      <span className="tag-row-body" aria-hidden="true">
                        <TapeRow c={c} from={listFrom} to={listTo} />
                      </span>
                      {c.state === 0 && <span className="tag-note tm-state halt" aria-hidden="true">halted</span>}
                      {end?.kind === 'cycle' && i === end.start && <span className="tag-note cycle">repeat starts</span>}
                    </li>
                  );
                })}
              </ol>
            ) : (
              <div className="tag-canvas-wrap" ref={pictureRef} tabIndex={0} role="region" aria-label="Picture">
                <canvas
                  ref={canvasRef}
                  className="tm-canvas"
                  width={pictureWidth * cell}
                  height={pictureRows.length * cell}
                  role="img"
                  aria-label={`Picture of steps ${fmt(firstRow)} to ${fmt(t)}, one row per step: each 1 on the tape is a black square, each 0 white, and the head's square is outlined in orange${cell >= LETTER_CELL ? ' with the state written in it' : ''}. ${ones(current.ones)} on the tape now.`}
                />
              </div>
            )}

            <div className="tag-table tm-table">
              <table>
                <caption>Rules</caption>
                <thead>
                  <tr>
                    <th scope="col">State</th>
                    <th scope="col">Reads</th>
                    <th scope="col">Write</th>
                    <th scope="col">Move</th>
                    <th scope="col">Next</th>
                  </tr>
                </thead>
                <tbody>
                  {machine.rules.map((r, i) => {
                    const s = stateName(Math.floor(i / 2) + 1);
                    const b = (i % 2) as Bit;
                    const label = `State ${s} reading ${b}`;
                    const active = activeRule === i;
                    return (
                      <tr key={i} className={[active ? 'active' : '', b === 0 ? 'tm-first' : ''].filter(Boolean).join(' ') || undefined}>
                        <th scope="row">
                          {b === 0 ? s : <span className="visually-hidden">{s}</span>}
                          {active && <span className="visually-hidden">{halted ? ' (this rule halted the machine)' : ' (the rule in use)'}</span>}
                        </th>
                        <td><span className="tag-cell tm-cell">{b}</span></td>
                        <td>
                          <button
                            type="button"
                            className="tm-toggle"
                            aria-label={`${label}: write ${r.write}`}
                            title={`Click to write ${1 - r.write} instead`}
                            onClick={() => setRule(i, { write: (1 - r.write) as Bit })}
                          >
                            {r.write}
                          </button>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="tm-toggle"
                            aria-label={`${label}: move ${moveWord(r.move)}`}
                            title={`Click to move ${moveWord(r.move === 'L' ? 'R' : 'L')} instead`}
                            onClick={() => setRule(i, { move: r.move === 'L' ? 'R' : 'L' })}
                          >
                            {r.move}
                          </button>
                        </td>
                        <td>
                          <select
                            aria-label={`${label}: next state`}
                            className={r.next === 0 ? 'tm-halt' : undefined}
                            aria-invalid={r.next > machine.states || undefined}
                            value={r.next}
                            onChange={e => setRule(i, { next: Number(e.target.value) })}
                          >
                            {stateOptions.map(n => (
                              <option key={n} value={n}>{n === 0 ? 'Z halt' : n > machine.states ? `${stateName(n)} missing` : stateName(n)}</option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className={`tag-stop${halted ? ' active' : ''}`}>
                {halted ? 'Halted: the last rule went to Z.' : 'Write and Move switch when clicked. Next state Z means halt.'}
              </p>
            </div>
          </div>

          <dl className="tm-counts" aria-label={skipped ? 'Counts from Skip to the end' : 'Counts'}>
            <div><dt>Steps</dt><dd>{fmt(skipped ? runner.steps : t)}</dd></div>
            <div><dt>1s on the tape</dt><dd>{fmt(skipped ? runner.ones : current.ones)}</dd></div>
            <div><dt>State</dt><dd>{(skipped ? runOutcome?.kind === 'halt' : halted) ? 'Z (halted)' : skipped ? (runOutcome ? 'still running' : 'running') : stateName(current.state)}</dd></div>
            <div>
              <dt>Records for {plural(machine.states, 'state')}</dt>
              <dd>{record ? <>BB({record.n}) = {fmt(record.steps)}, Σ({record.n}) = {fmt(record.ones)}</> : 'unknown'}</dd>
            </div>
          </dl>

          <div className="tag-controls">
            <button type="button" className="btn-theme primary" disabled={finished} onClick={() => { dropRun(); advance(1); }}>Step</button>
            <button type="button" className="btn-theme" disabled={finished} aria-pressed={playing} onClick={() => { dropRun(); setPlaying(p => !p); }}>
              {playing ? 'Pause' : 'Play'}
            </button>
            <button type="button" className="btn-theme" disabled={history.length < 2} onClick={back}>Back</button>
            <button type="button" className="btn-theme" disabled={history.length < 2 && !runner} onClick={resetTrace}>Reset</button>
            <label className="tag-speed">
              Speed{' '}
              <select value={speed} onChange={e => setSpeed(Number(e.target.value))}>
                {SPEEDS.map(([name], i) => <option key={name} value={i}>{name}</option>)}
              </select>
            </label>
            <span className="tag-controls-gap" />
            <button
              type="button"
              className="btn-theme"
              disabled={!valid || halted || !!runOutcome || (!!runner && !runPaused)}
              aria-describedby="tm-skip-hint"
              onClick={startRun}
            >
              Skip to the end
            </button>
            {runner && !runOutcome && (
              <button type="button" className="btn-theme" onClick={() => setRunPaused(p => !p)}>
                {runPaused ? 'Continue' : 'Stop'}
              </button>
            )}
          </div>
          <p className="tag-hint" id="tm-skip-hint">
            Step by step keeps every tape, so it stops after {fmt(MAX_HISTORY)} steps. Skip to the end runs at full
            speed without showing each step, for up to {fmt(MAX_RUN)} steps, then says how the run ends.
          </p>
          {/* While playing, the status changes too fast to read out; the result is announced when it stops. */}
          <p className="tag-status" role="status" aria-live={playing ? 'off' : 'polite'}>{status}</p>
          {runner && !runOutcome && (
            <p className="tag-status" aria-live="polite">
              {runPaused ? 'Stopped' : 'Running'}: step {fmt(runner.steps)}, {ones(runner.ones)} on the tape.
            </p>
          )}
          {verdict && (
            <div className={`tag-verdict kind-${verdict.kind === 'halt' ? 'halt' : verdict.kind === 'never' ? 'grow' : 'unknown'}`} aria-live="polite">
              <span className={`tag-kind kind-${verdict.kind === 'halt' ? 'halt' : verdict.kind === 'never' ? 'grow' : 'unknown'}`}>
                {verdict.kind === 'halt' ? 'Halts' : verdict.kind === 'never' ? 'Never halts' : 'Unknown'}
              </span>
              <span>{verdict.text}</span>
            </div>
          )}
          {(skipped || t > 0) && (
            <OnesChart
              points={skipped ? runner.points() : history.map((c, i) => [i, c.ones] as [number, number])}
              every={skipped ? runner.stride : 1}
              done={(skipped ? runOutcome?.kind === 'halt' : halted)
                ? `it halted with ${fmt(skipped ? runner.ones : current.ones)}`
                : `it has ${fmt(skipped ? runner.ones : current.ones)} now`}
            />
          )}
          <figcaption>
            {view === 'tape'
              ? <>Each row is the tape after one more step: a 1 is black, a 0 is white, and the head's square has a thick outline with the machine's state written in it.</>
              : <>Each row is the tape at one step, with time running down the page: a 1 is black, a 0 is white, and the head's square is outlined in orange{cell >= LETTER_CELL ? ', with the state written in it' : ''}.</>}
            {view === 'tape' && firstListed > 0 && ` Only the latest ${fmt(LIST_ROWS)} steps are listed.`}
            {view === 'picture' && firstRow > 0 && ` Only the latest ${fmt(PICTURE_ROWS)} steps are shown.`}
            {view === 'picture' && picToFull - picFrom + 1 > PICTURE_COLS && ` Only the leftmost ${fmt(PICTURE_COLS)} cells are shown.`}
          </figcaption>
        </figure>

        {errors.length > 0 && (
          <div className="tag-errors" role="alert">
            {errors.map(e => <p key={e}>{e}</p>)}
          </div>
        )}

        <section className={`tag-panel${layout.rule ? '' : ' collapsed'}`} aria-label="Machine settings">
          <div className="tag-panel-head">
            <span className="tag-panel-title">Machine</span>
            <span className="tag-panel-summary">{plural(machine.states, 'state')} · <code>{toCode(machine)}</code></span>
            <button
              type="button"
              className="tag-panel-toggle"
              aria-expanded={layout.rule}
              aria-controls="tm-rule-body"
              aria-label="Machine details"
              onClick={() => setLayoutValue({ rule: !layout.rule })}
            >
              <span aria-hidden="true">{layout.rule ? 'Hide' : 'Edit'}</span>
              <span className="tag-chevron" aria-hidden="true" />
            </button>
          </div>
          <div id="tm-rule-body" className="tag-panel-body" hidden={!layout.rule}>
            <div className="tag-panel-col">
              <div className="tag-field">
                <label htmlFor="tm-states">Number of states</label>
                <select id="tm-states" value={machine.states} onChange={e => apply(resize(machine, Number(e.target.value)))}>
                  {Array.from({ length: MAX_STATES }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <p className="tag-hint">
                Edit the rules in the table above. A new state starts with every rule set to write 1, move right and
                halt.
              </p>
              <div className="tag-inline">
                <button type="button" className="btn-theme tag-small" onClick={() => apply(randomMachine(machine.states))}>
                  Random machine
                </button>
                <span className="tag-hint">with {plural(machine.states, 'state')} and one halting rule</span>
              </div>
            </div>
            <div className="tag-panel-col">
              <div className="tag-field">
                <label htmlFor="tm-code">Machine code</label>
                <input
                  id="tm-code"
                  className="tag-word-input"
                  type="text"
                  spellCheck={false}
                  autoComplete="off"
                  aria-describedby="tm-code-hint"
                  aria-invalid={!!codeError || undefined}
                  value={codeDraft}
                  onChange={e => {
                    setCodeDraft(e.target.value);
                    const parsed = parseCode(e.target.value);
                    if ('error' in parsed) {
                      setCodeError(parsed.error);
                    } else {
                      setCodeError(null);
                      apply(parsed.machine, true);
                    }
                  }}
                  onBlur={() => {
                    if (!codeError) setCodeDraft(toCode(machine));
                  }}
                />
              </div>
              <p className="tag-hint" id="tm-code-hint">
                The format used by the <Cite to="bbchallenge">Busy Beaver Challenge</Cite>: one group per state, A
                first. Each group gives write, move and next state for reading 0, then for reading 1, and Z means
                halt. A code with a mistake leaves the table as it is.
              </p>
              {codeError && <p className="tm-code-error">{codeError}</p>}
            </div>
          </div>
        </section>
      </section>

      <section className="tag-about" aria-labelledby="how-heading">
        <h2 id="how-heading">How the machine works</h2>
        <p>
          The machine has a head that sits on one cell of the tape, and it is always in one of its states. Each step,
          it looks up the row of the table for its state and the symbol under the head. That row says what to write
          in the cell, which way to move the head (left or right), and which state to go to next. With 2 symbols, an
          n-state machine has 2n rows. When a row says to go to state Z, the machine still writes and moves, then
          halts; that last move counts as a step.
        </p>
        <p>
          A machine whose table never mentions Z can never halt, so the page doesn't run one. Having a halting
          rule isn't enough, though: the <strong>Never halts</strong> example has one, but it only ever reads 0s, so
          the row that halts is never used.
        </p>

        <h2>The busy beaver game</h2>
        <p>
          Radó's game: among all the machines with n states that halt when started on a blank tape, which one leaves
          the most 1s? That number is <strong>Σ(n)</strong>. A close cousin, <strong>BB(n)</strong>, is the most
          steps such a machine can take before halting. For 1, 2 and 4 states the same machine holds both records;
          for 3 states, it takes two different machines.
        </p>
        <div className="tm-records-wrap" tabIndex={0} role="region" aria-labelledby="records-caption">
          <table className="tm-records">
            <caption id="records-caption">The busy beaver records</caption>
            <thead>
              <tr>
                <th scope="col">States</th>
                <th scope="col">BB(n), most steps</th>
                <th scope="col">Σ(n), most 1s</th>
                <th scope="col">Proved by</th>
              </tr>
            </thead>
            <tbody>
              {RECORDS.map(r => (
                <tr key={r.n}>
                  <th scope="row">{r.n}</th>
                  <td>{fmt(r.steps)}</td>
                  <td>{fmt(r.ones)}</td>
                  <td>
                    {r.n <= 2 && <Cite to="rado">Radó, 1962</Cite>}
                    {r.n === 3 && <Cite to="linRado">Lin and Radó, 1965</Cite>}
                    {r.n === 4 && <Cite to="brady">Brady, 1983</Cite>}
                    {r.n === 5 && <Cite to="bbchallenge">Busy Beaver Challenge, 2024</Cite>}
                  </td>
                </tr>
              ))}
              <tr>
                <th scope="row">6</th>
                <td>more than 2↑↑↑5</td>
                <td>unknown</td>
                <td><Cite to="quanta2025">still open</Cite></td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="tm-note">
          <strong>A note on names.</strong> This page follows <Cite to="quanta2025">Quanta Magazine</Cite> and the Busy
          Beaver Challenge, which write BB(n) for the most steps. Radó and{' '}
          <Cite to="mathworld">MathWorld</Cite> call the most steps S(n) and keep Σ(n) for the most 1s, and some
          books call Σ(n) itself “the busy beaver function.” The numbers are the same; only the letters differ.
        </p>

        <h2>Five states: 47 million steps</h2>
        <p>
          The 5-state champion was found by Heiner Marxen and Jürgen Buntrock in{' '}
          <Cite to="marxenBuntrock">1989</Cite>. It halts after 47,176,870
          steps, leaving 4,098 1s. Proving that no other 5-state machine does better took until 2024, when the online{' '}
          <Cite to="bbchallenge">Busy Beaver Challenge</Cite> finished checking every one of them, with the proof
          verified by computer (<Cite to="quanta2024">Quanta</Cite> tells the story).
        </p>
        <p>
          Step by step, this page keeps a copy of the tape for every step so that Back works, which is why it stops
          after {fmt(MAX_HISTORY)} steps: at one step a second, the 5-state champion would take a year and a half.
          Skip to the end keeps only the current tape and runs the whole thing in a second or two. It stops at{' '}
          {fmt(MAX_RUN)} steps, a little past BB(5), and that is enough for any machine with 5 states or fewer: one
          that runs longer than BB(n) steps can never halt. For 6 states nobody knows where to stop.
        </p>

        <h2>Why nobody can compute BB(n)</h2>
        <p>
          If you knew BB(n), you could decide whether any n-state machine halts: run it for BB(n) steps, and if it
          hasn't halted by then, it never will. Turing proved that no program can decide that for every machine, so
          no program can compute BB(n) for every n. It grows faster than any function a computer can calculate.
        </p>
        <p>
          The 6-state record is already beyond reach. In 2025 a machine was found that runs for more than 2↑↑↑5
          steps, a number far too large to write down, and some 6-state machines behave like unsolved problems in
          mathematics. One, nicknamed Antihydra, almost certainly never halts, but proving it would take an
          advance on problems like the <a href="/computing/collatz/">Collatz conjecture</a> (
          <Cite to="quanta2025">Quanta, 2025</Cite>).
        </p>
      </section>

      <section className="tag-sources" aria-labelledby="sources-heading">
        <h2 id="sources-heading">References</h2>
        <ReferenceList />
      </section>

      <p className="tag-back">
        <a href="/computing/">Back to all lessons</a>
      </p>
    </main>
  );
};

export default TuringMachines;
