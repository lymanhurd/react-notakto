import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import '../../shared/theme.css';
import '../lesson.css';
import './tag.css';
import {
  COLLATZ, MAX_LENGTH, MAX_STEPS, POST, PRESETS, type Outcome, type PresetKind, type TagSystem, Runner,
  alphabet, collatzShortcut, haltReason, isSymbol, repeatedSymbol, ruleMap, step, validate,
} from './logic';
import { Cite, ReferenceList } from './references';
import { markExplored } from '../explored';

/** Step-by-step mode keeps every word, so it stops at this many steps (Skip to the end goes much further). */
const MAX_HISTORY = 5000;
/** ...or when the words it keeps add up to this many symbols. */
const MAX_HISTORY_SYMBOLS = 2_000_000;
/** The step list shows this many of the latest rows, each cut off after this many symbols. */
const LIST_ROWS = 40;
const LIST_COLS = 160;
/** The picture shows at most this many of the latest steps, and this many cells across. */
const PICTURE_ROWS = 400;
const PICTURE_COLS = 1200;
/** Squares in the picture are this many pixels, and shrink only when a row wouldn't fit across. */
const PICTURE_CELL = 8;
/** The length chart puts steps at most this many pixels apart, and dots its points while they are at least this far apart. */
const CHART_GAP = 24;
const CHART_DOT_GAP = 9;
/** Stage presses or steps per second for each playback speed. */
const SPEEDS = [['Slow', 1], ['Medium', 4], ['Fast', 20], ['Fastest', 300]] as const;

/** Okabe–Ito colors, which stay distinct for common kinds of color blindness, and their names for the key. */
const PALETTE = ['#0072b2', '#e69f00', '#009e73', '#cc79a7', '#56b4e9', '#d55e00', '#f0e442', '#999999'];
const PALETTE_NAMES = ['blue', 'orange', 'green', 'pink', 'sky blue', 'red', 'yellow', 'gray'];

const KIND_LABEL: Record<PresetKind, string> = { halt: 'Halts', cycle: 'Cycles', grow: 'Grows', open: 'Unsolved' };

const formatRule = ([s, p]: [string, string]) => `${s} → ${p || '∅'}`;

const sameSystem = (a: TagSystem, b: TagSystem) =>
  a.m === b.m && a.halt === b.halt
  && a.rules.length === b.rules.length && a.rules.every(([s, p], i) => b.rules[i][0] === s && b.rules[i][1] === p);

const fmt = (n: number) => n.toLocaleString('en-US');

/** "4 steps" / "1 step". */
const plural = (n: number, word: string) => `${fmt(n)} ${word}${n === 1 ? '' : 's'}`;

const shorten = (w: string, n = 40) => (w.length > n ? `${w.slice(0, n)}…` : w || '(empty)');

interface Setup {
  system: TagSystem;
  word: string;
}

function setupFromUrl(): Setup {
  const q = new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search);
  const preset = PRESETS.find(p => p.id === q.get('preset')) ?? PRESETS[0];
  if (!q.has('rules')) return { system: preset.system, word: q.get('word') ?? preset.word };
  const m = Number(q.get('m'));
  const rules: [string, string][] = [];
  for (const part of (q.get('rules') ?? '').split(',')) {
    const [s, p = ''] = part.split(':');
    if (s && isSymbol(s) && !rules.some(r => r[0] === s)) rules.push([s, p]);
  }
  return {
    system: {
      m: Number.isInteger(m) && m >= 1 && m <= 20 ? m : 2,
      rules,
      halt: (q.get('halt') ?? '').slice(0, 1),
    },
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

/** Which panels are open, remembered between visits on this device. */
type PanelId = 'rule' | 'display';
const LAYOUT_KEY = 'tag-layout-v1';
type View = 'steps' | 'picture';
type Align = 'tape' | 'left';
interface Layout {
  panels: Record<PanelId, boolean>;
  view: View;
  align: Align;
  stages: boolean;
}
const DEFAULT_LAYOUT: Layout = { panels: { rule: true, display: true }, view: 'steps', align: 'tape', stages: true };

function loadLayout(): Layout {
  try {
    const saved = JSON.parse(localStorage.getItem(LAYOUT_KEY) ?? '{}') as Partial<Layout>;
    return { ...DEFAULT_LAYOUT, ...saved, panels: { ...DEFAULT_LAYOUT.panels, ...saved.panels } };
  } catch {
    return DEFAULT_LAYOUT;
  }
}

/** Colors for each symbol in the picture: for 0/1 systems, 1 is ink and 0 is blank. */
function symbolColors(symbols: string[], ink: string, blank: string): Map<string, string> {
  return new Map(symbolKey(symbols).map(({ symbol, index }) =>
    [symbol, index === 'ink' ? ink : index === 'blank' ? blank : PALETTE[index]]));
}

/** Which color each symbol gets: a palette index, or ink and blank for the 1 and 0 of a 0/1 system. */
function symbolKey(symbols: string[]): { symbol: string; index: number | 'ink' | 'blank' }[] {
  const binary = symbols.length <= 3 && symbols.includes('0') && symbols.includes('1');
  let next = 0;
  return symbols.map(symbol => ({
    symbol,
    index: binary && symbol === '0' ? 'blank' : binary && symbol === '1' ? 'ink' : next++ % PALETTE.length,
  }));
}

/** The picture's key in words, such as "a is blue, b is orange". */
const keyText = (symbols: string[]) => symbolKey(symbols).map(({ symbol, index }) =>
  `${symbol} is ${index === 'ink' ? 'dark' : index === 'blank' ? 'blank' : PALETTE_NAMES[index]}`).join(', ');

/** One step of the list in words, for screen readers (the drawn row is hidden from them). */
function rowText(i: number, word: string, m: number, production: string | null, stage: 0 | 1 | 2 | 3, result?: string): string {
  const show = (w: string) => {
    const chars = [...w];
    if (!chars.length) return 'empty';
    const shown = chars.slice(0, LIST_COLS).join(' ');
    return chars.length > LIST_COLS ? `${shown} and ${fmt(chars.length - LIST_COLS)} more` : shown;
  };
  if (i === 0 || production === null) return `Start: ${show(word)}.`;
  const head = [...word][0] ?? '';
  const append = production ? `append ${show(production)}` : 'append nothing';
  if (stage === 1) return `Step ${i}, in progress: the first symbol is ${head}, so ${append}.`;
  if (stage === 2) return `Step ${i}, in progress: ${show(word)}, then ${append.replace('append', 'appended')}. Next, erase ${m}.`;
  return `Step ${i}: first symbol ${head}, ${append}, erase ${m}, giving ${show(result ?? '')}.`;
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
    let x = slide ? y * m : 0;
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

/**
 * One row of the step list, drawn as the previous word with this step's changes marked:
 * the first symbol (which picks the rule), the appended production, and the erased front.
 * stage 1 shows only the first symbol, stage 2 adds the production, and a finished step
 * (stage 3) also erases the front.
 */
const Row = ({ word, m, production, stage, cols }: {
  word: string; m: number; production: string | null; stage: 0 | 1 | 2 | 3; cols: number;
}) => {
  const chars = [...word];
  const appended = stage >= 2 && production !== null ? [...production] : [];
  const cells = [...chars, ...appended];
  const shown = cells.slice(0, cols);
  const hidden = cells.length - shown.length;
  return (
    <span className="tag-cells">
      {shown.map((c, i) => {
        const classes = ['tag-cell'];
        if (stage >= 1 && i === 0) classes.push('head');
        if (stage === 3 && i < m) classes.push('erased');
        if (i >= chars.length) classes.push('appended');
        return <span key={i} className={classes.join(' ')}>{c}</span>;
      })}
      {stage >= 2 && production === '' && <span className="tag-cell appended empty" title="Nothing is appended">∅</span>}
      {hidden > 0 && <span className="tag-more">+{fmt(hidden)}</span>}
    </span>
  );
};

/**
 * Plot word length against step as a small line chart. When the run cycles, the chart stops at the
 * end of the first time around the cycle, which is shaded: after that the lengths just repeat.
 */
const LengthChart = ({ lengths, stride, cycle }: {
  lengths: number[]; stride: number; cycle: { start: number; period: number } | null;
}) => {
  // Draw in real pixels, so a short run stays narrow (at most CHART_GAP pixels per step) instead
  // of being stretched across the page, and its points can be marked with round dots.
  const wrapRef = useRef<HTMLDivElement>(null);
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

  const shown = cycle ? lengths.slice(0, Math.ceil((cycle.start + cycle.period) / stride) + 1) : lengths;
  const H = 140;
  const PAD = 8;
  /** Room on the left for the length labels. */
  const LEFT = 8 + 8 * String(Math.max(...shown, 1)).length;
  const max = Math.max(...shown, 1);
  const lastStep = Math.max(1, cycle ? cycle.start + cycle.period : (shown.length - 1) * stride);
  const plotWidth = Math.max(40, Math.min(available - LEFT - PAD - 2, lastStep * CHART_GAP));
  const x = (step: number) => LEFT + (Math.min(step, lastStep) / lastStep) * plotWidth;
  const y = (l: number) => H - PAD - (l / max) * (H - 2 * PAD);
  const coords = shown.map((l, i) => [x(i * stride), y(l)] as const);
  /** Mark each point while they are far enough apart not to run into each other. */
  const dots = shown.length > 1 && plotWidth / (shown.length - 1) >= CHART_DOT_GAP;
  const W = LEFT + plotWidth + PAD;
  const label = `Chart of word length over ${plural(lastStep, 'step')}; the longest word has ${plural(max, 'symbol')}.`
    + (cycle ? ` Steps ${fmt(cycle.start)} to ${fmt(lastStep)} are one time around the cycle.` : '');
  return (
    <figure className="tag-chart" ref={wrapRef}>
      {shown.length > 1 && (
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={label}>
          <line className="tag-chart-axis" x1={LEFT} x2={LEFT} y1={PAD} y2={H - PAD} />
          <line className="tag-chart-axis" x1={LEFT} x2={W - PAD} y1={H - PAD} y2={H - PAD} />
          <text className="tag-chart-label" x={LEFT - 4} y={PAD + 4} textAnchor="end">{max}</text>
          <text className="tag-chart-label" x={LEFT - 4} y={H - PAD + 4} textAnchor="end">0</text>
          {cycle && <rect className="tag-chart-cycle" x={x(cycle.start)} y={0} width={W - x(cycle.start)} height={H} />}
          <polyline points={coords.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(' ')} fill="none" stroke="currentColor" strokeWidth="1.5" />
          {dots && coords.map(([px, py], i) => <circle key={i} cx={px} cy={py} r={3} fill="currentColor" />)}
        </svg>
      )}
      <figcaption>
        Length of the word over {cycle ? 'the' : 'the first'} {plural(lastStep, 'step')} (longest: {plural(max, 'symbol')}).
        {cycle && <> The shaded part, steps {fmt(cycle.start)} to {fmt(lastStep)}, is one time around the cycle; after that the lengths repeat.</>}
      </figcaption>
    </figure>
  );
};

type TraceEnd = { kind: 'halt' } | { kind: 'cycle'; start: number } | { kind: 'full' } | null;
interface RuleRow { symbol: string; production: string }

const toRows = (sys: TagSystem): RuleRow[] => sys.rules.map(([symbol, production]) => ({ symbol, production }));

/** Rules from the editor's rows, with any problems. Empty rows are skipped. */
function readRows(rows: RuleRow[]): { rules: [string, string][]; errors: string[] } {
  const rules: [string, string][] = [];
  const errors: string[] = [];
  for (const { symbol, production } of rows) {
    if (!symbol && !production) continue;
    if (!symbol) errors.push(`The rule for ${production} needs a symbol on the left.`);
    else if (!isSymbol(symbol)) errors.push(`"${symbol}" can't be a symbol.`);
    else if (rules.some(r => r[0] === symbol)) errors.push(`${symbol} has two rules.`);
    else if ([...production].some(c => !isSymbol(c))) errors.push(`The rule for ${symbol} has a space or punctuation that can't be a symbol.`);
    else rules.push([symbol, production]);
  }
  return { rules, errors };
}

const TagSystems = () => {
  const [setup, setSetup] = useState(setupFromUrl);
  const { system, word } = setup;
  const [mDraft, setMDraft] = useState(String(system.m));
  const [rows, setRows] = useState<RuleRow[]>(() => toRows(system));
  const [wordDraft, setWordDraft] = useState(word);
  const [ruleErrors, setRuleErrors] = useState<string[]>([]);
  const [randomLength, setRandomLength] = useState('12');
  const [collatzN, setCollatzN] = useState(String(word.length));
  const [layout, setLayout] = useState(loadLayout);
  const { panels, view, align, stages } = layout;

  useEffect(() => {
    try {
      localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout));
    } catch {
      // Private browsing; the layout just isn't remembered.
    }
  }, [layout]);
  const togglePanel = (id: PanelId) => setLayout(l => ({ ...l, panels: { ...l.panels, [id]: !l.panels[id] } }));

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
  /** How far the next step has got when it's shown in stages: 0 not started, 1 first symbol, 2 appended. */
  const [stage, setStage] = useState<0 | 1 | 2>(0);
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

  const resetTrace = (w: string) => {
    setHistory([w]);
    seen.current = new Map([[w, 0]]);
    symbolCount.current = w.length;
    setEnd(null);
    setStage(0);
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
    setRows(toRows(p.system));
    setWordDraft(p.word);
    setRuleErrors([]);
    setCollatzN(String(p.word.length));
    apply({ system: p.system, word: p.word });
  };

  const setWord = (w: string) => {
    setWordDraft(w);
    apply({ system, word: w });
  };

  const changeRows = (next: RuleRow[]) => {
    setRows(next);
    const parsed = readRows(next);
    setRuleErrors(parsed.errors);
    if (!parsed.errors.length) apply({ system: { ...system, rules: parsed.rules }, word });
  };

  const current = history[history.length - 1];
  const t = history.length - 1;
  const reason = valid ? haltReason(system, current) : null;
  const finished = !valid || !!end || reason !== null;

  // Badges: any run, Post's system, a system of the student's own that halts, the Collatz system.
  const ran = valid && (t > 0 || runOutcome !== null);
  const halted = valid && ((t > 0 && reason !== null) || runOutcome?.kind === 'halt');
  const isPost = sameSystem(system, POST);
  // "Your own" system: not a preset, and changed from the one the page opened with (a puzzle's link opens one).
  const [openedWith] = useState(system);
  const own = !preset && !sameSystem(system, openedWith);
  useEffect(() => {
    if (!ran) return;
    markExplored(
      'tag-systems:run',
      ...(isPost ? ['tag-systems:post' as const] : []),
      ...(halted && own ? ['tag-systems:own-halt' as const] : []),
      ...(halted && isCollatz ? ['tag-systems:collatz' as const] : []),
    );
  }, [ran, halted, isPost, isCollatz, own]);

  /** Take n whole steps of the trace (fewer if it ends). */
  const commit = (n: number) => {
    const out = history.slice();
    let done: TraceEnd = null;
    for (let i = 0; i < n; i++) {
      const next = step(system, rules, out[out.length - 1]);
      if (next === null) {
        done = { kind: 'halt' };
        break;
      }
      if (out.length > MAX_HISTORY || symbolCount.current + next.length > MAX_HISTORY_SYMBOLS) {
        done = { kind: 'full' };
        break;
      }
      out.push(next);
      symbolCount.current += next.length;
      const before = seen.current.get(next);
      if (before !== undefined) {
        done = { kind: 'cycle', start: before };
        break;
      }
      seen.current.set(next, out.length - 1);
      if (haltReason(system, next)) {
        done = { kind: 'halt' };
        break;
      }
    }
    setHistory(out);
    setStage(0);
    if (done) {
      setEnd(done);
      setPlaying(false);
    }
  };

  /** The Step button: a whole step, or the next stage of one. */
  const advance = (n = 1) => {
    if (finished) return;
    if (!stages) commit(n);
    else if (stage < 2) setStage(s => (s + 1) as 1 | 2);
    else commit(1);
  };

  const back = () => {
    setPlaying(false);
    if (stage > 0) {
      setStage(s => (s - 1) as 0 | 1);
      return;
    }
    if (history.length < 2) return;
    const last = history[history.length - 1];
    if (seen.current.get(last) === history.length - 1) seen.current.delete(last);
    symbolCount.current -= last.length;
    setHistory(history.slice(0, -1));
    setEnd(null);
  };

  // Playback.
  useEffect(() => {
    if (!playing) return;
    const perSecond = SPEEDS[speed][1] * (stages ? 1 : 2);
    const interval = Math.max(1000 / perSecond, 16);
    const perTick = Math.max(1, Math.round(perSecond * interval / 1000));
    const id = window.setInterval(() => advance(perTick), interval);
    return () => window.clearInterval(id);
  });

  // Once Skip to the end knows the answer, fill in the step list and picture up to it too (as far
  // as step by step can keep). A ref, so the run's timer always calls this render's version.
  const fillTo = useRef<(outcome: Outcome) => void>(() => {});
  useEffect(() => {
    fillTo.current = (outcome: Outcome) => {
      if (end) return;
      const target = outcome.kind === 'halt' ? outcome.steps
        : outcome.kind === 'cycle' ? outcome.start + outcome.period
          : MAX_HISTORY + 1;
      if (target > t) commit(Math.min(target, MAX_HISTORY + 1) - t);
    };
  });

  // Skip to the end, a chunk at a time so the page stays responsive.
  useEffect(() => {
    if (!runner || runOutcome || runPaused) return;
    const id = window.setTimeout(() => {
      const outcome = runner.advance(250_000);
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
    setRunner(new Runner(system, word));
  };

  // Keep the newest row of the step list in view.
  useLayoutEffect(() => {
    const picture = pictureRef.current;
    if (picture) picture.scrollTop = picture.scrollHeight;
    const list = listRef.current;
    if (!list) return;
    list.scrollTop = list.scrollHeight;
    // Symbols drift right as the front is erased, so also scroll to where the newest row begins.
    const cell = list.lastElementChild?.querySelector<HTMLElement>('.tag-cell');
    list.scrollLeft = cell ? Math.max(0, cell.offsetLeft - 120) : 0;
  }, [history, stage, view]);

  // ---- Step list --------------------------------------------------------
  const firstListed = Math.max(0, history.length - LIST_ROWS);
  /** Column where row i's drawing starts, in symbols, when symbols stay in place. */
  const columnOf = (i: number) => (align === 'tape' ? Math.max(0, i - 1) * system.m - Math.max(0, firstListed - 1) * system.m : 0);
  const headOf = (w: string) => [...w][0] ?? '';
  interface ListRow { i: number; word: string; production: string | null; stage: 0 | 1 | 2 | 3; column: number }
  const listRows: ListRow[] = history.slice(firstListed).map((w, k) => {
    const i = firstListed + k;
    // Row 0 is the starting word. Row i ≥ 1 is drawn from the word before it, with step i marked.
    if (i === 0) return { i, word: w, production: null, stage: 0, column: 0 };
    const prev = history[i - 1];
    return { i, word: prev, production: rules.get(headOf(prev)) ?? '', stage: 3, column: columnOf(i) };
  });
  if (stages && stage > 0) {
    listRows.push({ i: t + 1, word: current, production: rules.get(headOf(current)) ?? '', stage, column: columnOf(t + 1) });
  }
  /** The symbol whose rule is in use: the one being shown in stages, or the one behind the latest step. */
  const activeSymbol = stage > 0 ? headOf(current) : t > 0 ? headOf(history[t - 1]) : null;
  const cycleStart = end?.kind === 'cycle' ? end.start : null;

  // ---- Picture ----------------------------------------------------------
  const firstRow = Math.max(0, history.length - PICTURE_ROWS);
  const pictureRows = history.slice(firstRow);
  const slide = align === 'tape';
  const fullWidth = pictureRows.reduce((w, r, i) => Math.max(w, [...r].length + (slide ? i * system.m : 0)), 1);
  const pictureWidth = Math.min(fullWidth, PICTURE_COLS);
  const colors = useMemo(() => {
    const css = typeof document === 'undefined' ? null : getComputedStyle(document.documentElement);
    const ink = css?.getPropertyValue('--ink').trim() || '#18234a';
    return symbolColors(symbols, ink, '');
  }, [symbols]);

  useEffect(() => {
    if (view === 'picture' && canvasRef.current) drawPicture(canvasRef.current, pictureRows, system.m, slide, colors, pictureWidth);
  });

  // Collatz numbers: the number of a's each time the word is all a's.
  const collatzSeen = isCollatz ? history.filter(w => repeatedSymbol(w) === 'a').map(w => w.length) : [];
  const collatzStart = isCollatz && repeatedSymbol(word) === 'a' ? word.length : null;
  const collatzExpected = collatzStart ? collatzShortcut(collatzStart) : [];

  // ---- Text -------------------------------------------------------------
  const stopText = (sys: Pick<TagSystem, 'm'>) => `fewer than ${sys.m} symbols`;
  const haltText = (r: 'length' | 'symbol') =>
    r === 'symbol' ? `the halting symbol ${system.halt} is at the front` : `the word has ${stopText(system)}`;

  const stageText = stage === 1
    ? `Step ${fmt(t + 1)}: the first symbol is ${headOf(current)}, so its rule says to append ${rules.get(headOf(current)) || 'nothing'}.`
    : stage === 2
      ? `Step ${fmt(t + 1)}: appended ${rules.get(headOf(current)) || 'nothing'}. Next, erase the first ${plural(system.m, 'symbol')}.`
      : null;

  const status = !valid
    ? 'Fix the problems in the rule below to run this system.'
    : stageText ?? (end?.kind === 'cycle'
      ? `Step ${fmt(t)} is the same word as step ${fmt(end.start)}, so the run cycles forever, repeating every ${plural(t - end.start, 'step')}.`
      : reason
        ? `Halted after ${plural(t, 'step')}: ${haltText(reason)}.`
        : end?.kind === 'full'
          ? `Step by step stops at ${fmt(t)} steps. Skip to the end keeps going.`
          : `Step ${fmt(t)}: the word has ${plural([...current].length, 'symbol')}.`);

  /** The verdict shown in the outcome box: from Skip to the end, or from stepping when that already ended. */
  const verdict: { kind: 'halt' | 'cycle' | 'grow' | 'unknown'; text: string } | null = runOutcome
    ? runOutcome.kind === 'halt'
      ? { kind: 'halt', text: `Halts after ${plural(runOutcome.steps, 'step')}, at ${shorten(runOutcome.word)}.` }
      : runOutcome.kind === 'cycle'
        ? {
          kind: 'cycle',
          text: `Cycles: step ${fmt(runOutcome.start + runOutcome.period)} is the same word as step ${fmt(runOutcome.start)}, so the same ${plural(runOutcome.period, 'word')} repeat forever.`,
        }
        : runOutcome.reason === 'length'
          ? {
            kind: 'grow',
            text: `Probably grows forever: after ${plural(runOutcome.steps, 'step')} the word has passed ${plural(MAX_LENGTH, 'symbol')} without halting or repeating. Running it can't prove that, though.`,
          }
          : {
            kind: 'unknown',
            text: `No answer yet: after ${plural(runOutcome.steps, 'step')} the word has ${plural(runOutcome.length, 'symbol')} and hasn't halted or repeated.`,
          }
    : end?.kind === 'cycle'
      ? { kind: 'cycle', text: `Cycles: from step ${fmt(end.start)} on, the same ${plural(t - end.start, 'word')} repeat forever.` }
      : reason && t > 0
        ? { kind: 'halt', text: `Halts after ${plural(t, 'step')}.` }
        : null;

  const ruleSummary = `m = ${system.m} · ${system.rules.map(formatRule).join(', ') || 'no rules'}${system.halt ? ` · halt at ${system.halt}` : ''} · stops at ${stopText(system)}`;
  const displaySummary = [view === 'steps' ? 'Step list' : 'Picture', align === 'tape' ? 'symbols in place' : 'left-aligned', stages ? 'in stages' : 'whole steps'].join(' · ');
  const setLayoutValue = (patch: Partial<Layout>) => {
    setLayout(l => ({ ...l, ...patch }));
    if (patch.stages === false) setStage(0);
  };

  return (
    <main id="main" className="lesson-page tag-page">
      <p className="eyebrow">Computing in the Small · Lesson 2</p>
      <h1>Tag Systems</h1>
      <p className="lesson-lead">
        Take a word made of a few symbols. Look at its first symbol and add that symbol's word to the end. Then erase
        a fixed number of symbols from the front. Repeat. That's a <strong>tag system</strong>, one of the simplest
        machines ever invented, and still powerful enough to compute anything a computer can.
      </p>
      <p className="tag-scope">
        A run can end three ways. It <strong>halts</strong> when the word gets too short or the halting symbol reaches
        the front. It <strong>cycles</strong> when it comes back to a word it has seen before. Or it{' '}
        <strong>grows</strong> longer and longer forever. Try an example of each:
      </p>

      <section className="tag-explorer" aria-labelledby="explorer-heading">
        <h2 id="explorer-heading" className="visually-hidden">Explorer</h2>

        <div className="tag-presets" role="group" aria-label="Examples">
          {PRESETS.map(p => (
            <button
              key={p.id}
              type="button"
              className={`btn-theme tag-preset kind-${p.kind}`}
              aria-pressed={preset?.id === p.id}
              onClick={() => loadPreset(p.id)}
            >
              {p.name}
            </button>
          ))}
        </div>
        <p className="tag-blurb">
          {preset
            ? <><span className={`tag-kind kind-${preset.kind}`}>{KIND_LABEL[preset.kind]}</span> {preset.blurb}</>
            : 'Your own system. Share it by copying the address bar.'}
        </p>

        <figure className="tag-figure">
          <section className={`tag-display${panels.display ? '' : ' collapsed'}`} aria-label="Display settings">
            <div id="tag-display-body" className="tag-display-body" hidden={!panels.display}>
              <fieldset className="tag-tool">
                <legend className="tag-tool-label">Show</legend>
                <label className="tag-inline">
                  <input type="radio" name="tag-view" checked={view === 'steps'} onChange={() => setLayoutValue({ view: 'steps' })} />
                  Step list
                </label>
                <label className="tag-inline">
                  <input type="radio" name="tag-view" checked={view === 'picture'} onChange={() => setLayoutValue({ view: 'picture' })} />
                  Picture
                </label>
              </fieldset>
              <fieldset className="tag-tool">
                <legend className="tag-tool-label">Rows</legend>
                <label className="tag-inline" title="Each symbol stays in its column, so the word drifts right as the front is erased.">
                  <input type="radio" name="tag-align" checked={align === 'tape'} onChange={() => setLayoutValue({ align: 'tape' })} />
                  Keep symbols in place
                </label>
                <label className="tag-inline">
                  <input type="radio" name="tag-align" checked={align === 'left'} onChange={() => setLayoutValue({ align: 'left' })} />
                  Line up on the left
                </label>
              </fieldset>
              <div className="tag-tool">
                <label className="tag-inline">
                  <input type="checkbox" checked={stages} onChange={e => setLayoutValue({ stages: e.target.checked })} />
                  Show each step in stages
                </label>
              </div>
            </div>
            <button
              type="button"
              className="tag-display-toggle"
              aria-expanded={panels.display}
              aria-controls="tag-display-body"
              onClick={() => togglePanel('display')}
            >
              <span>Display settings</span>
              {!panels.display && <span className="tag-panel-summary">{displaySummary}</span>}
              <span className="tag-chevron" aria-hidden="true" />
            </button>
          </section>

          <div className="tag-stage">
            {view === 'steps' ? (
              <ol className="tag-steps" ref={listRef} aria-label="Steps" tabIndex={0} style={{ ['--tag-m' as string]: system.m }}>
                {listRows.map(r => {
                  const inCycle = cycleStart !== null && r.i >= cycleStart;
                  const pending = r.i > t;
                  const classes = [pending ? 'pending' : '', r.i === t && !pending && stage === 0 ? 'current' : '', inCycle ? 'in-cycle' : ''];
                  return (
                    <li key={r.i} className={classes.filter(Boolean).join(' ') || undefined}>
                      <span className="visually-hidden">
                        {rowText(r.i, r.word, system.m, r.production, r.stage, r.stage === 3 ? history[r.i] : undefined)}
                      </span>
                      <span className="tag-step-number" aria-hidden="true">{fmt(r.i)}</span>
                      <span className="tag-row-body" aria-hidden="true" style={{ paddingLeft: `calc(${r.column} * var(--tag-cell))` }}>
                        <Row word={r.word} m={system.m} production={r.production} stage={r.stage} cols={LIST_COLS} />
                      </span>
                      {cycleStart !== null && r.i === cycleStart && <span className="tag-note cycle">cycle starts</span>}
                      {cycleStart !== null && r.i === t && <span className="tag-note cycle">same as step {fmt(cycleStart)}</span>}
                      {r.i === t && !pending && reason && valid && <span className="tag-note halt">halts</span>}
                      {isCollatz && !pending && repeatedSymbol(history[r.i]) === 'a' && <span className="tag-note">n = {fmt(history[r.i].length)}</span>}
                    </li>
                  );
                })}
              </ol>
            ) : (
              <div className="tag-canvas-wrap" ref={pictureRef} tabIndex={0} role="region" aria-label="Picture">
                <canvas
                  ref={canvasRef}
                  className="tag-canvas"
                  width={pictureWidth}
                  height={pictureRows.length}
                  style={{ width: `min(100%, ${pictureWidth * PICTURE_CELL}px)` }}
                  role="img"
                  aria-label={`Picture of steps ${fmt(firstRow)} to ${fmt(t)}, one row per step, one colored square per symbol: ${keyText(symbols)}.`}
                />
              </div>
            )}

            <div className="tag-table">
              <table>
                <caption>Append, then erase {system.m}</caption>
                <tbody>
                  {system.rules.map(([s, p]) => (
                    <tr key={s} className={activeSymbol === s ? 'active' : undefined}>
                      <th scope="row"><span className="tag-cell head">{s}</span></th>
                      <td aria-hidden="true">→</td>
                      <td>{p ? <code>{p}</code> : <span className="tag-hint">nothing</span>}</td>
                    </tr>
                  ))}
                  {system.halt && (
                    <tr className={reason === 'symbol' ? 'active' : undefined}>
                      <th scope="row"><span className="tag-cell head">{system.halt}</span></th>
                      <td aria-hidden="true">→</td>
                      <td>halt</td>
                    </tr>
                  )}
                </tbody>
              </table>
              <p className={`tag-stop${reason === 'length' ? ' active' : ''}`}>Halts at {stopText(system)}.</p>
            </div>
          </div>

          <div className="tag-controls">
            <button type="button" className="btn-theme primary" disabled={finished} onClick={() => advance(1)}>
              {stages ? (stage === 0 ? 'Step' : stage === 1 ? 'Append' : 'Erase') : 'Step'}
            </button>
            <button type="button" className="btn-theme" disabled={finished} aria-pressed={playing} onClick={() => setPlaying(p => !p)}>
              {playing ? 'Pause' : 'Play'}
            </button>
            <button type="button" className="btn-theme" disabled={history.length < 2 && stage === 0} onClick={back}>
              Back
            </button>
            <button type="button" className="btn-theme" disabled={history.length < 2 && stage === 0} onClick={() => resetTrace(word)}>
              Reset
            </button>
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
              disabled={!valid || (!!runner && !runOutcome && !runPaused)}
              aria-describedby="tag-skip-hint"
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
          <p className="tag-hint" id="tag-skip-hint">
            Play shows one step at a time. Skip to the end runs at full speed without showing each step, for up to{' '}
            {fmt(MAX_STEPS)} steps, then shows how the run ends.
          </p>
          {/* While playing, the status changes too fast to read out; the result is announced when it stops. */}
          <p className="tag-status" role="status" aria-live={playing ? 'off' : 'polite'}>{status}</p>
          {runner && !runOutcome && (
            <p className="tag-status" aria-live="polite">
              {runPaused ? 'Stopped' : 'Running'}: step {fmt(runner.steps)}, longest word so far {plural(runner.maxLength, 'symbol')}.
            </p>
          )}
          {verdict && (
            <div className={`tag-verdict kind-${verdict.kind}`} aria-live="polite">
              <span className={`tag-kind kind-${verdict.kind}`}>
                {verdict.kind === 'halt' ? 'Halts' : verdict.kind === 'cycle' ? 'Cycles' : verdict.kind === 'grow' ? 'Grows?' : 'Unknown'}
              </span>
              <span>{verdict.text}</span>
            </div>
          )}
          {(runner ? runner.steps > 0 : t > 0) && (
            <LengthChart
              lengths={runner && runner.steps > t ? runner.lengths : history.map(w => [...w].length)}
              stride={runner && runner.steps > t ? runner.stride : 1}
              cycle={runOutcome?.kind === 'cycle' ? runOutcome : end?.kind === 'cycle' ? { start: end.start, period: t - end.start } : null}
            />
          )}
          {view === 'picture' && (
            <figcaption>
              Each row is the word at one step, one colored square per symbol, with time running down the page.{' '}
              <span className="tag-key">
                {symbolKey(symbols).map(({ symbol, index }) => (
                  <span key={symbol} className="tag-key-item">
                    <span
                      className="tag-key-swatch"
                      aria-hidden="true"
                      style={{ background: index === 'ink' ? 'var(--ink)' : index === 'blank' ? 'var(--tag-blank)' : PALETTE[index] }}
                    />
                    {symbol} is {index === 'ink' ? 'dark' : index === 'blank' ? 'blank' : PALETTE_NAMES[index]}
                  </span>
                ))}
              </span>
              {firstRow > 0 && ` Only the latest ${fmt(PICTURE_ROWS)} steps are shown.`}
              {fullWidth > PICTURE_COLS && ` Words are cut off after ${fmt(PICTURE_COLS)} symbols.`}
            </figcaption>
          )}
          {view === 'steps' && (
            <figcaption>
              Each row copies the word above, marks its <span className="tag-cell head">first</span> symbol, appends that
              symbol's <span className="tag-cell appended">word</span>, and <span className="tag-cell erased">erases</span>{' '}
              the first {plural(system.m, 'symbol')}.
              {firstListed > 0 && ` Only the latest ${fmt(LIST_ROWS)} steps are listed.`}
            </figcaption>
          )}
        </figure>

        {isCollatz && (
          <div className="tag-collatz">
            <p>
              <strong>Collatz numbers so far:</strong> {collatzSeen.length ? collatzSeen.map(fmt).join(', ') : 'none yet'}
            </p>
            {collatzStart !== null && (
              <p className="tag-hint">
                Starting from {fmt(collatzStart)}, the shortcut Collatz rule (halve an even number; take an odd n to
                (3n + 1)/2) gives {collatzExpected.slice(0, 30).map(fmt).join(', ')}{collatzExpected.length > 30 ? ', …' : ''}.
              </p>
            )}
          </div>
        )}

        {errors.length > 0 && (
          <div className="tag-errors" role="alert">
            {errors.map(e => <p key={e}>{e}</p>)}
          </div>
        )}

        <section className={`tag-panel${panels.rule ? '' : ' collapsed'}`} aria-label="Rule settings">
          <div className="tag-panel-head">
            <span className="tag-panel-title">Rule</span>
            <span className="tag-panel-summary">{ruleSummary}</span>
            <button
              type="button"
              className="tag-panel-toggle"
              aria-expanded={panels.rule}
              aria-controls="tag-rule-body"
              aria-label="Rule details"
              onClick={() => togglePanel('rule')}
            >
              <span aria-hidden="true">{panels.rule ? 'Hide' : 'Edit'}</span>
              <span className="tag-chevron" aria-hidden="true" />
            </button>
          </div>
          <div id="tag-rule-body" className="tag-panel-body" hidden={!panels.rule}>
            <div className="tag-panel-col">
              <div className="tag-field">
                <label htmlFor="tag-m">Erasure number</label>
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
              </div>
              <fieldset className="tag-field tag-rules">
                <legend>Append</legend>
                <ul>
                  {rows.map((r, i) => (
                    <li key={i}>
                      <input
                        className="tag-symbol"
                        type="text"
                        maxLength={1}
                        spellCheck={false}
                        aria-label={`Symbol ${i + 1}`}
                        value={r.symbol}
                        onChange={e => changeRows(rows.map((x, j) => (j === i ? { ...x, symbol: e.target.value.trim().slice(0, 1) } : x)))}
                      />
                      <span aria-hidden="true">→</span>
                      <input
                        className="tag-production"
                        type="text"
                        spellCheck={false}
                        autoComplete="off"
                        aria-label={`Word appended after ${r.symbol || `symbol ${i + 1}`}`}
                        placeholder="nothing"
                        value={r.production}
                        onChange={e => changeRows(rows.map((x, j) => (j === i ? { ...x, production: e.target.value.replace(/\s/g, '') } : x)))}
                      />
                      <button
                        type="button"
                        className="btn-theme tag-small"
                        aria-label={`Remove the rule for ${r.symbol || `symbol ${i + 1}`}`}
                        onClick={() => changeRows(rows.filter((_, j) => j !== i))}
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
                <button type="button" className="btn-theme tag-small" onClick={() => setRows([...rows, { symbol: '', production: '' }])}>
                  Add a rule
                </button>
              </fieldset>
            </div>

            <div className="tag-panel-col">
              <fieldset className="tag-field">
                <legend>Halt when</legend>
                <span className="tag-inline">the word has fewer than {system.m} symbols</span>
                <span className="tag-inline">
                  <label htmlFor="tag-halt">or this halting symbol is first:</label>
                  <input
                    id="tag-halt"
                    className="tag-symbol"
                    type="text"
                    maxLength={1}
                    spellCheck={false}
                    placeholder="none"
                    value={system.halt}
                    onChange={e => apply({ system: { ...system, halt: e.target.value.trim().slice(0, 1) }, word })}
                  />
                </span>
              </fieldset>

              <div className="tag-field">
                <label htmlFor="tag-word">Starting word</label>
                <input
                  id="tag-word"
                  className="tag-word-input"
                  type="text"
                  spellCheck={false}
                  autoComplete="off"
                  value={wordDraft}
                  onChange={e => setWord(e.target.value.replace(/\s/g, ''))}
                />
              </div>
              <div className="tag-inline">
                <button
                  type="button"
                  className="btn-theme tag-small"
                  disabled={!symbols.filter(s => s !== system.halt).length}
                  onClick={() => {
                    const pool = symbols.filter(s => s !== system.halt);
                    const n = Math.min(1000, Math.max(1, Math.round(Number(randomLength)) || 12));
                    setWord(Array.from({ length: n }, () => pool[Math.floor(Math.random() * pool.length)]).join(''));
                  }}
                >
                  Random word
                </button>
                <label htmlFor="tag-random-length">of length</label>
                <input
                  id="tag-random-length"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={1000}
                  value={randomLength}
                  onChange={e => setRandomLength(e.target.value)}
                />
              </div>
              {isCollatz && (
                <div className="tag-inline">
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
                    className="btn-theme tag-small"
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
                <div className="tag-tries">
                  <p className="tag-hint">Other starting words:</p>
                  <ul>
                    {[
                      ['100100100000', 'halts after 418 steps'],
                      ['100000', 'cycles from step 17'],
                      ['100100100000100000', 'cycles from step 2,141'],
                      ['100100100100100100000100000', 'cycles from step 24,560'],
                    ].map(([w, text]) => (
                      <li key={w}>
                        <button type="button" className="btn-theme tag-small" onClick={() => setWord(w)}>
                          <code>{w}</code>
                        </button>{' '}
                        {text}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </section>
      </section>

      <section className="tag-about" aria-labelledby="outcomes-heading">
        <h2 id="outcomes-heading">Halt, cycle, or grow</h2>
        <p>
          Every run does one of three things. Halting and cycling can be seen by running: the page checks every new
          word against all the words before it, so a repeat is caught the moment it happens. Growing forever is
          different. No amount of running can show that a word will <em>never</em> halt or repeat, so when Skip to the
          end gives up after {fmt(MAX_STEPS)} steps or {fmt(MAX_LENGTH)} symbols, that is a guess, not an answer. For
          the Grows forever example there is a short proof instead: a word of 2k a's becomes 2k b's, which become 4k
          a's.
        </p>
        <p>
          In fact there is no method at all that decides, for every tag system and starting word, which of the three
          will happen. Tag systems can imitate any computer, so such a method would also solve the halting problem,
          which Alan Turing proved impossible.
        </p>
        <h2>Halting symbols</h2>
        <p>
          A run always halts when the word has fewer symbols than the erasure number, since there aren't enough to
          erase. A system can also have a <strong>halting symbol</strong>: the run stops as soon as it reaches the
          front. That is how tag systems that imitate a computer signal that the computation is done.
        </p>
        <h2>Post's problem of tag</h2>
        <p>
          In 1921 the logician <strong>Emil Post</strong> studied the system with erasure number 3 and the rules
          0 → 00 and 1 → 1101, and asked whether every starting word eventually halts or cycles. A century later,
          nobody knows. <Cite to="wolfram">Stephen Wolfram</Cite> checked every starting word up to length 75 and found
          that all of them halt or cycle, some only after hundreds of billions of steps, but there is no proof that
          every word does. Notice that only every third symbol matters: the symbols in between are erased without
          being looked at.
        </p>
        <h2>Tag systems and 3N+1</h2>
        <p>
          The Collatz system, from <Cite to="deMol">Liesbeth De Mol</Cite>, has erasure number 2 and the rules
          a → bc, b → a, c → aaa. Start it with n copies of a. Whenever the word is all a's again, the number of a's
          is the next number in the 3N+1 sequence, taking an odd n straight to (3n + 1)/2. So asking whether this tag
          system always halts is the same as asking whether the 3N+1 sequence always reaches 1, the famous
          unsolved <a href="/computing/collatz/">Collatz problem</a>.
        </p>
        <h2>Simple, but universal</h2>
        <p>
          Post described tag systems in print in <Cite to="post">1943</Cite>. In <Cite to="minsky">1961</Cite> Marvin
          Minsky proved that tag systems can imitate any Turing machine, and so any computer program, and in{' '}
          <Cite to="cockeMinsky">1964</Cite> he and John Cocke showed that erasure number 2 is already enough.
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

export default TagSystems;
