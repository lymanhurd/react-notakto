import { useEffect, useMemo, useRef, useState } from 'react';
import '../../shared/theme.css';
import '../lesson.css';
import './ca.css';
import {
  PATTERNS, type Flip, type Start, complement, evolveWithFlips, toggleFlip, dependsOn, equivalents, evolve, initialRow, isNeighborsOnly, mirror, output,
  patternLabel, representative, rerandomizeParity, seedFromClock, toggleBit, usedPatterns, wolframClass,
} from './logic';
import { markExplored } from '../explored';
import { CATEGORIES, NEIGHBORS_ONLY, type CategoryId } from './categories';
import { CategoryDialog } from './CategoryDialog';
import { Cite, ReferenceList } from './references';

/** Cells across the picture. Odd, so a single starting cell sits exactly in the middle. */
const RESOLUTIONS = [51, 101, 201, 401, 801] as const;
const DEFAULT_RESOLUTION = 201;

/** Which relative of the chosen rule is shown, as named in the address bar. */
const VARIANTS = ['original', 'mirror', 'complement', 'both'] as const;

interface Settings {
  /** The rule the user chose; the four related-rule buttons stay anchored to it. */
  base: number;
  /** Which of its relatives is drawn: 0 original, 1 mirror, 2 complement, 3 both. */
  variant: number;
  start: Start;
  seed: number;
  cells: number;
  /** Color the two checkerboard halves of a neighbors-only rule. */
  parity: boolean;
  /** Which halves to draw. */
  show: Show;
  /** Seeds that re-randomized the even or odd cells of the starting row (neighbors-only rules only). */
  evenSeed: number | null;
  oddSeed: number | null;
  /** Cells flipped by hand, to watch a change spread. */
  flips: Flip[];
}

/** At most this many flipped cells are kept (and written to the address bar). */
const MAX_FLIPS = 200;

type Show = 'both' | 'even' | 'odd';

/** Rule number of one relative of a rule: 0 itself, 1 mirror, 2 complement, 3 both. */
const variantRule = (base: number, variant: number) =>
  variant === 1 ? mirror(base) : variant === 2 ? complement(base) : variant === 3 ? mirror(complement(base)) : base;

const clampRule = (n: number) => Math.min(255, Math.max(0, Math.round(n)));

/**
 * Settings from the address bar (?rule=30&view=mirror&start=random&seed=123&cells=401), so a picture can
 * be shared.
 */
function settingsFromUrl(): Settings {
  const q = new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search);
  const rule = Number(q.get('rule'));
  const seed = Number(q.get('seed'));
  const cells = Number(q.get('cells'));
  const variant = VARIANTS.indexOf((q.get('view') ?? 'original') as (typeof VARIANTS)[number]);
  const seedParam = (name: string) => {
    const n = Number(q.get(name));
    return q.has(name) && Number.isInteger(n) && n >= 0 ? n : null;
  };
  const show = q.get('show');
  const flips = (q.get('flip') ?? '').split(',').filter(Boolean).slice(0, MAX_FLIPS)
    .map(f => f.split('.').map(Number))
    .filter(([t, x]) => Number.isInteger(t) && Number.isInteger(x) && t >= 0 && x >= 0)
    .map(([t, x]) => [t, x] as const);
  return {
    base: q.has('rule') && Number.isFinite(rule) ? clampRule(rule) : 30,
    variant: Math.max(0, variant),
    start: q.get('start') === 'random' ? 'random' : 'single',
    seed: q.has('seed') && Number.isInteger(seed) && seed >= 0 ? seed : seedFromClock(),
    cells: (RESOLUTIONS as readonly number[]).includes(cells) ? cells : DEFAULT_RESOLUTION,
    parity: q.get('parity') === 'on',
    show: show === 'even' || show === 'odd' ? show : 'both',
    evenSeed: seedParam('even'),
    oddSeed: seedParam('odd'),
    flips,
  };
}

function writeUrl({ base, variant, start, seed, cells, parity, show, evenSeed, oddSeed, flips }: Settings) {
  const q = new URLSearchParams({ rule: String(base) });
  if (variant > 0) q.set('view', VARIANTS[variant]);
  if (start === 'random') {
    q.set('start', 'random');
    q.set('seed', String(seed));
  }
  if (cells !== DEFAULT_RESOLUTION) q.set('cells', String(cells));
  if (parity) {
    q.set('parity', 'on');
    if (show !== 'both') q.set('show', show);
    if (evenSeed !== null) q.set('even', String(evenSeed));
    if (oddSeed !== null) q.set('odd', String(oddSeed));
  }
  if (flips.length) q.set('flip', flips.map(([t, x]) => `${t}.${x}`).join(','));
  try {
    window.history.replaceState(null, '', `${window.location.pathname}?${q}`);
  } catch {
    // Not available in some test environments; the page works without it.
  }
}

/** Draw the rows on the canvas, one canvas pixel per cell; CSS scales it up crisply. */
function draw(canvas: HTMLCanvasElement, rows: Uint8Array[], parity: Show | null, before: Uint8Array[] | null) {
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return;
  const style = getComputedStyle(canvas);
  const color = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
  const on = color('--ca-on', '#18234a');
  const off = color('--ca-off', '#fffdf7');
  ctx.fillStyle = off;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (parity === null) {
    ctx.fillStyle = on;
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) if (row[x]) ctx.fillRect(x, y, 1, 1);
    });
  } else {
    drawHalves(ctx, rows, parity, color);
  }
  if (before) {
    // Cells that differ from the picture without the hand-flipped cells.
    const diffOn = color('--ca-diff-on', '#b0175a');
    const diffOff = color('--ca-diff-off', '#f6c9dc');
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (row[x] === before[y][x]) continue;
        if (parity !== null && parity !== 'both' && (x + y) % 2 !== (parity === 'even' ? 0 : 1)) continue;
        ctx.fillStyle = row[x] ? diffOn : diffOff;
        ctx.fillRect(x, y, 1, 1);
      }
    });
  }
}

function drawHalves(
  ctx: CanvasRenderingContext2D, rows: Uint8Array[], parity: Show, color: (name: string, fallback: string) => string,
) {
  // Checkerboard halves: a cell is "even" when its column plus its row number is even.
  const halves = [
    { half: 0, fill: color('--ca-even', '#0072b2'), shown: parity !== 'odd' },
    { half: 1, fill: color('--ca-odd', '#c26a00'), shown: parity !== 'even' },
  ];
  for (const { half, fill, shown } of halves) {
    if (!shown) continue;
    ctx.fillStyle = fill;
    rows.forEach((row, y) => {
      for (let x = (half + y) % 2; x < row.length; x += 2) if (row[x]) ctx.fillRect(x, y, 1, 1);
    });
  }
}

/** One neighborhood and the cell it produces, drawn as small squares. */
const Pattern = ({ p, value, used }: { p: number; value: number; used: boolean }) => (
  <span className="ca-pattern" aria-hidden="true">
    <span className="ca-triple">
      {[4, 2, 1].map(bit => <span key={bit} className={`ca-cell${p & bit ? ' on' : ''}`} />)}
    </span>
    <span className={`ca-cell ca-result${value ? ' on' : ''}`} />
    <span className="ca-bit">{value}</span>
    <span className="ca-use">{used ? '\u00a0' : 'unused'}</span>
  </span>
);

/** "left and right" from a list of names. */
const listWords = (words: string[]) =>
  words.length <= 1 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;

/** One collapsible part of a panel. */
const Section = ({ title, badge, open, onToggle, children }: {
  title: string; badge?: string; open: boolean; onToggle: (open: boolean) => void; children: React.ReactNode;
}) => (
  <details className="ca-section" open={open} onToggle={e => onToggle(e.currentTarget.open)}>
    <summary>
      <span className="ca-section-title">{title}</span>
      {badge && <span className="ca-badge">{badge}</span>}
    </summary>
    <div className="ca-section-body">{children}</div>
  </details>
);

type PanelId = 'rule' | 'display';
type SectionId = 'bits' | 'related' | 'about';

interface Layout {
  panels: Record<PanelId, boolean>;
  sections: Record<SectionId, boolean>;
}

const LAYOUT_KEY = 'ca-layout-v2';
const DEFAULT_LAYOUT: Layout = {
  panels: { rule: true, display: true },
  sections: { bits: true, related: true, about: true },
};

/** Which panels and sections are open, remembered between visits on this device. */
function loadLayout(): Layout {
  try {
    const saved = JSON.parse(window.localStorage.getItem(LAYOUT_KEY) ?? '{}') as Partial<Layout>;
    return {
      panels: { ...DEFAULT_LAYOUT.panels, ...saved.panels },
      sections: { ...DEFAULT_LAYOUT.sections, ...saved.sections },
    };
  } catch {
    return DEFAULT_LAYOUT;
  }
}

function saveLayout(layout: Layout) {
  try {
    window.localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout));
  } catch {
    // Private browsing or no storage: the layout just isn't remembered.
  }
}

const CellularAutomata = () => {
  const [settings, setSettings] = useState(settingsFromUrl);
  const { base, variant, start, seed, cells, parity, show, evenSeed, oddSeed, flips } = settings;
  const [highlight, setHighlight] = useState(true);
  const rule = variantRule(base, variant);
  const neighborsOnly = isNeighborsOnly(rule);
  // The halves only stay apart on a ring with an even number of cells, so add one cell when needed.
  const parityOn = parity && neighborsOnly;
  const width = parityOn && cells % 2 === 1 ? cells + 1 : cells;

  // Badges: each Wolfram class looked at, Rule 110 (or a relative), and any change made here.
  useEffect(() => {
    markExplored(`cellular-automata:class-${wolframClass(rule)}`, ...(representative(rule) === 110 ? ['cellular-automata:110' as const] : []));
  }, [rule]);
  const firstSettings = useRef(settings);
  useEffect(() => {
    if (settings !== firstSettings.current) markExplored('cellular-automata:run');
  }, [settings]);
  const [openCategory, setOpenCategory] = useState<CategoryId | null>(null);
  const [ruleDraft, setRuleDraft] = useState(String(rule));
  const [seedDraft, setSeedDraft] = useState(String(seed));
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [cursor, setCursor] = useState({ t: 0, x: Math.floor(width / 2) });
  const [cursorShown, setCursorShown] = useState(false);
  const [cursorNote, setCursorNote] = useState('');
  const [layout, setLayout] = useState<Layout>(() => {
    const saved = loadLayout();
    // A shared link with flipped cells shows the display settings so the flips are easy to find.
    return settings.flips.length ? { ...saved, panels: { ...saved.panels, display: true } } : saved;
  });
  const { panels, sections } = layout;
  useEffect(() => saveLayout(layout), [layout]);
  const togglePanel = (id: PanelId) => setLayout(l => ({ ...l, panels: { ...l.panels, [id]: !l.panels[id] } }));
  const setSection = (id: SectionId, open: boolean) =>
    setLayout(l => (l.sections[id] === open ? l : { ...l, sections: { ...l.sections, [id]: open } }));

  const rowsCount = (cells + 1) / 2;
  const first = useMemo(() => {
    let row = initialRow(width, start, seed);
    if (parityOn && evenSeed !== null) row = rerandomizeParity(row, 0, evenSeed);
    if (parityOn && oddSeed !== null) row = rerandomizeParity(row, 1, oddSeed);
    return row;
  }, [width, start, seed, parityOn, evenSeed, oddSeed]);
  const activeFlips = flips.filter(([t, x]) => t < rowsCount && x < width);
  const before = useMemo(() => evolve(rule, first, rowsCount), [rule, first, rowsCount]);
  const rows = useMemo(
    () => (flips.length ? evolveWithFlips(rule, first, rowsCount, flips) : before),
    [rule, first, rowsCount, flips, before],
  );
  const changed = useMemo(
    () => rows.reduce((n, row, t) => n + row.reduce((m, v, x) => m + (v !== before[t][x] ? 1 : 0), 0), 0),
    [rows, before],
  );
  const diffRows = highlight && rows !== before ? before : null;
  const used = useMemo(() => usedPatterns(rows), [rows]);
  const usedCount = PATTERNS.filter(p => used & (1 << p)).length;
  const drawMode = parityOn ? show : null;

  useEffect(() => {
    if (canvasRef.current) draw(canvasRef.current, rows, drawMode, diffRows);
  }, [rows, drawMode, diffRows]);

  // Redraw when the color scheme changes, since the cell colors follow the theme.
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!media) return;
    const redraw = () => canvasRef.current && draw(canvasRef.current, rows, drawMode, diffRows);
    media.addEventListener?.('change', redraw);
    return () => media.removeEventListener?.('change', redraw);
  }, [rows, drawMode, diffRows]);

  /** Flip the cell in step t, column x (or put it back if it was flipped already). */
  const flipCell = (t: number, x: number) =>
    setSettings(s => {
      const next = toggleFlip(s.flips, t, x);
      return next.length > MAX_FLIPS ? s : { ...s, flips: next };
    });

  const onCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const x = Math.floor(((e.clientX - box.left) / box.width) * width);
    const t = Math.floor(((e.clientY - box.top) / box.height) * rowsCount);
    if (x >= 0 && x < width && t >= 0 && t < rowsCount) {
      flipCell(t, x);
      setCursor({ t, x });
    }
  };

  useEffect(() => writeUrl(settings), [settings]);

  const update = (next: Partial<Settings>) => {
    setSettings(s => ({ ...s, ...next }));
    if (next.seed !== undefined) setSeedDraft(String(next.seed));
  };

  const relatives = equivalents(base);

  /** Choose a new rule outright: it becomes the anchor of the related rules. */
  const chooseRule = (r: number) => {
    update({ base: r, variant: 0 });
    setRuleDraft(String(r));
  };

  /** Show one of the anchored rule's relatives, without changing the anchor. */
  const chooseVariant = (v: number) => {
    update({ variant: v });
    setRuleDraft(String(relatives[v].rule));
  };

  // The first button for each different rule; later buttons with the same rule are marked "(same)".
  const firstIndex = (i: number) => relatives.findIndex(o => o.rule === relatives[i].rule);
  const distinctIndexes = relatives.map((_, i) => i).filter(i => firstIndex(i) === i);
  const binary = rule.toString(2).padStart(8, '0');
  const reseeded = parityOn && (evenSeed !== null || oddSeed !== null);
  const startText = (start === 'single' ? 'a single cell' : `a random row (seed ${seed})`)
    + (reseeded ? ` with its ${listWords([evenSeed !== null ? 'blue' : '', oddSeed !== null ? 'orange' : ''].filter(Boolean))} cells re-randomized` : '');
  const inputs = ([[4, 'left'], [2, 'self'], [1, 'right']] as const).filter(([bit]) => dependsOn(rule, bit)).map(([, n]) => n);
  const category = CATEGORIES.find(c => c.id === openCategory);
  const displaySummary = [
    `${width} cells`,
    start === 'single' ? 'single cell' : `random, seed ${seed}`,
    activeFlips.length ? `${activeFlips.length} flipped` : '',
    parityOn ? 'halves colored' : '',
  ].filter(Boolean).join(' · ');

  const pictureLabel = `Rule ${rule} starting from ${startText}, ${width} cells across and ${rowsCount} steps down.`
    + (activeFlips.length ? ` ${activeFlips.length} ${activeFlips.length === 1 ? 'cell was' : 'cells were'} flipped by hand, changing ${changed} cells in all.` : '')
    + (parityOn ? ` ${show === 'both' ? 'Even cells are blue and odd cells orange' : `Only the ${show === 'even' ? 'blue (even)' : 'orange (odd)'} cells are shown`}.` : '');

  // Keyboard cursor on the picture: one cell, moved with the arrow keys and flipped with Enter.
  const cur = { t: Math.min(cursor.t, rowsCount - 1), x: Math.min(cursor.x, width - 1) };
  const describeCell = (t: number, x: number) => {
    const isFlipped = flips.some(([ft, fx]) => ft === t && fx === x);
    const differs = rows[t][x] !== before[t][x];
    return `Step ${t}, cell ${x + 1} of ${width}: ${rows[t][x] ? 'on' : 'off'}`
      + (isFlipped ? ', flipped by hand' : differs ? ', changed by a flip' : '')
      + `. ${rows[t].reduce((n, v) => n + v, 0)} of ${width} cells on in this step.`;
  };

  const onCanvasKey = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    const big = e.shiftKey ? 10 : 1;
    let { t, x } = cur;
    switch (e.key) {
      case 'ArrowLeft': x -= big; break;
      case 'ArrowRight': x += big; break;
      case 'ArrowUp': t -= big; break;
      case 'ArrowDown': t += big; break;
      case 'PageUp': t -= 10; break;
      case 'PageDown': t += 10; break;
      case 'Home': x = 0; break;
      case 'End': x = width - 1; break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        flipCell(t, x);
        setCursorNote(`${rows[t][x] ? 'Turned off' : 'Turned on'} step ${t}, cell ${x + 1}.`);
        return;
      case 'd':
      case 'D':
        e.preventDefault();
        setCursorNote(`${pictureLabel} ${describeCell(t, x)}`);
        return;
      default:
        return;
    }
    e.preventDefault();
    t = Math.max(0, Math.min(rowsCount - 1, t));
    x = Math.max(0, Math.min(width - 1, x));
    setCursor({ t, x });
    setCursorNote(describeCell(t, x));
  };

  return (
    <main id="main" className="lesson-page ca-page">
      <p className="eyebrow">Computing in the Small · Lesson 3</p>
      <h1>Cellular Automata</h1>
      <p className="lesson-lead">
        Start with a row of cells, each one on or off. Give every cell the same simple rule for what it becomes next,
        based only on itself and its two neighbors. Each new row goes below the last, so the picture shows the whole
        history, with time running down the page.
      </p>
      <p className="ca-scope">
        This page is about the <strong>elementary cellular automata</strong>: each cell has two states
        (k&nbsp;=&nbsp;2, on or off) and sees only its nearest neighbor on each side (radius r&nbsp;=&nbsp;1). That
        gives 2<sup>3</sup>&nbsp;=&nbsp;8 neighborhoods and 2<sup>8</sup>&nbsp;=&nbsp;256 possible rules, numbered 0
        to 255. Stephen Wolfram shows all 256 in <Cite to="nks"><cite>A New Kind of Science</cite>, chapter 3</Cite>.
      </p>

      <section className="ca-explorer" aria-labelledby="explorer-heading">
        <h2 id="explorer-heading" className="visually-hidden">Explorer</h2>

        <figure className="ca-figure">
          <section className={`ca-display${panels.display ? '' : ' collapsed'}`} aria-label="Display settings">
            <div id="ca-display-body" className="ca-display-body" hidden={!panels.display}>
              <div className="ca-tool">
                <label className="ca-tool-label" htmlFor="ca-cells-select">Width</label>
                <select id="ca-cells-select" value={cells} onChange={e => update({ cells: Number(e.target.value), flips: [] })}>
                  {RESOLUTIONS.map(n => <option key={n} value={n}>{n} cells</option>)}
                </select>
                <span className="ca-size">{rowsCount} steps</span>
              </div>

              <fieldset className="ca-tool">
                <legend className="ca-tool-label">Start</legend>
                <label className="ca-inline">
                  <input type="radio" name="ca-start" checked={start === 'single'} onChange={() => update({ start: 'single', evenSeed: null, oddSeed: null, flips: [] })} />
                  Single cell
                </label>
                <label className="ca-inline">
                  <input type="radio" name="ca-start" checked={start === 'random'} onChange={() => update({ start: 'random', evenSeed: null, oddSeed: null, flips: [] })} />
                  Random cells
                </label>
                {start === 'random' && (
                  <span className="ca-seed">
                    <label htmlFor="ca-seed-input">Seed</label>
                    <input
                      id="ca-seed-input"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      value={seedDraft}
                      title="The same seed always gives the same starting row."
                      onChange={e => {
                        setSeedDraft(e.target.value);
                        const n = Number(e.target.value);
                        if (e.target.value !== '' && Number.isInteger(n) && n >= 0) setSettings(s => ({ ...s, seed: n, flips: [] }));
                      }}
                      onBlur={() => setSeedDraft(String(seed))}
                    />
                    <button type="button" className="btn-theme ca-small" onClick={() => update({ seed: seedFromClock(), evenSeed: null, oddSeed: null, flips: [] })}>
                      New random seed
                    </button>
                  </span>
                )}
              </fieldset>

              <div className="ca-tool" role="group" aria-labelledby="ca-flips-label">
                <span className="ca-tool-label" id="ca-flips-label">Flips</span>
                <span className="ca-flip-status" aria-live="polite">
                  {activeFlips.length === 0
                    ? 'No cells flipped.'
                    : `${activeFlips.length} ${activeFlips.length === 1 ? 'cell' : 'cells'} flipped, ${changed} ${changed === 1 ? 'cell differs' : 'cells differ'} in all.`}
                </span>
                <button type="button" className="btn-theme ca-small" disabled={flips.length === 0} onClick={() => update({ flips: [] })}>
                  Clear flipped cells
                </button>
                <label className="ca-inline">
                  <input type="checkbox" checked={highlight} onChange={e => setHighlight(e.target.checked)} />
                  Highlight what changed
                </label>
                {highlight && activeFlips.length > 0 && (
                  <span className="ca-legend">
                    <span><span className="ca-swatch diff-on" aria-hidden="true" /> now on</span>
                    <span><span className="ca-swatch diff-off" aria-hidden="true" /> now off</span>
                  </span>
                )}
              </div>

              {neighborsOnly && (
                <div className="ca-tool" role="group" aria-labelledby="ca-halves-label">
                  <span className="ca-tool-label" id="ca-halves-label">Halves</span>
                  <label className="ca-inline" title={`A ${NEIGHBORS_ONLY.toLowerCase()} rule splits into two checkerboard halves that never affect each other.`}>
                    <input type="checkbox" checked={parity} onChange={e => update({ parity: e.target.checked })} />
                    Color the two halves
                  </label>
                  {parity && (
                    <>
                      <span className="ca-show" role="radiogroup" aria-label="Show">
                        {([['both', 'Both'], ['even', 'Blue only'], ['odd', 'Orange only']] as const).map(([v, text]) => (
                          <label key={v} className="ca-inline">
                            <input type="radio" name="ca-show" checked={show === v} onChange={() => update({ show: v })} />
                            {v === 'even' && <span className="ca-swatch even" aria-hidden="true" />}
                            {v === 'odd' && <span className="ca-swatch odd" aria-hidden="true" />}
                            {text}
                          </label>
                        ))}
                      </span>
                      <span className="ca-reseed">
                        <button type="button" className="btn-theme ca-small" onClick={() => update({ evenSeed: seedFromClock() + 1 })}>
                          Re-randomize blue starting cells
                        </button>
                        <button type="button" className="btn-theme ca-small" onClick={() => update({ oddSeed: seedFromClock() + 2 })}>
                          Re-randomize orange starting cells
                        </button>
                        <button
                          type="button"
                          className="btn-theme ca-small"
                          disabled={evenSeed === null && oddSeed === null}
                          onClick={() => update({ evenSeed: null, oddSeed: null })}
                        >
                          Restore starting row
                        </button>
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>
            <button
              type="button"
              className="ca-display-toggle"
              aria-expanded={panels.display}
              aria-controls="ca-display-body"
              onClick={() => togglePanel('display')}
            >
              <span>Display settings</span>
              {!panels.display && <span className="ca-panel-summary">{displaySummary}</span>}
              <span className="ca-chevron" aria-hidden="true" />
            </button>
          </section>
          <div className="ca-canvas-wrap">
            <canvas
              ref={canvasRef}
              className="ca-canvas"
              onClick={onCanvasClick}
              onKeyDown={onCanvasKey}
              onFocus={() => setCursorShown(true)}
              onBlur={() => setCursorShown(false)}
              width={width}
              height={rowsCount}
              tabIndex={0}
              role="application"
              aria-roledescription="picture"
              aria-label={pictureLabel}
              aria-describedby="ca-canvas-keys"
            />
            {cursorShown && (
              <span
                className="ca-cursor"
                aria-hidden="true"
                style={{
                  left: `${(cur.x / width) * 100}%`,
                  top: `${(cur.t / rowsCount) * 100}%`,
                  width: `${100 / width}%`,
                  height: `${100 / rowsCount}%`,
                }}
              />
            )}
          </div>
          <p id="ca-canvas-keys" className="visually-hidden">
            Arrow keys move between cells (with Shift, 10 at a time), Home and End go to the ends of a step, Enter
            or Space flips the cell, and D describes the picture.
          </p>
          <p className="visually-hidden" aria-live="polite">{cursorNote}</p>
          <figcaption>
            Rule {rule} from {startText}, {width} cells across and {rowsCount} steps down
            {width !== cells ? ' (one cell added so the two halves stay apart)' : ''}. The left and right edges wrap
            around. Click any cell to flip it and watch the change spread, or Tab to the picture and use the arrow
            keys and Enter.
          </figcaption>
        </figure>

        <section className={`ca-panel${panels.rule ? '' : ' collapsed'}`} aria-label="Rule settings">
          <div className="ca-panel-head">
            <label htmlFor="ca-rule-input" className="ca-panel-title">Rule</label>
            <input
              id="ca-rule-input"
              type="number"
              inputMode="numeric"
              min={0}
              max={255}
              aria-label="Rule number"
              value={ruleDraft}
              onChange={e => {
                setRuleDraft(e.target.value);
                const n = Number(e.target.value);
                if (e.target.value !== '' && Number.isFinite(n)) update({ base: clampRule(n), variant: 0 });
              }}
              onBlur={() => setRuleDraft(String(rule))}
            />
            <span className="ca-binary">
              = <code>{binary}</code> in binary
            </span>
            <button
              type="button"
              className="ca-panel-toggle"
              aria-expanded={panels.rule}
              aria-controls="ca-rule-body"
              aria-label="Rule details"
              onClick={() => togglePanel('rule')}
            >
              <span aria-hidden="true">{panels.rule ? 'Hide details' : 'Show details'}</span>
              <span className="ca-chevron" aria-hidden="true" />
            </button>
          </div>
          <div id="ca-rule-body" className="ca-panel-body" hidden={!panels.rule}>
            <Section title="Bits" open={sections.bits} onToggle={o => setSection('bits', o)}>
              <p className="ca-hint" id="ca-bits-hint">
                Each bit says what a cell becomes for one pattern of left, self and right. Click a bit to flip it.
                Bits marked unused never come up in this picture, so flipping them would change nothing here.
              </p>
              <div className="ca-bits" role="group" aria-label="Rule bits" aria-describedby="ca-bits-hint">
                {PATTERNS.map(p => {
                  const value = output(rule, p);
                  const isUsed = (used & (1 << p)) !== 0;
                  return (
                    <button
                      key={p}
                      type="button"
                      className={`ca-bit-button${isUsed ? '' : ' unused'}`}
                      aria-pressed={value === 1}
                      aria-label={`${patternLabel(p).split('').join(' ')} becomes ${value}${isUsed ? '' : ', unused in this picture'}`}
                      onClick={() => chooseRule(toggleBit(rule, p))}
                    >
                      <Pattern p={p} value={value} used={isUsed} />
                    </button>
                  );
                })}
              </div>
              <p className="ca-hint ca-bits-summary" aria-live="polite">
                This picture uses {usedCount === 8 ? 'all 8 bits' : `${usedCount} of the 8 bits`}. The rule{' '}
                {inputs.length === 0
                  ? 'ignores all three cells: its output is always the same.'
                  : `depends on ${listWords(inputs)}${inputs.length < 3 ? ` only` : ''}.`}
              </p>
            </Section>

            <div className="ca-section-row">
              <Section title="Related rules" open={sections.related} onToggle={o => setSection('related', o)}>
                <p className="ca-hint">
                  Mirror swaps left and right (100 with 001, 110 with 011). Complement swaps on and off.
                  {distinctIndexes.length < 4 && (
                    <>
                      {' '}Rule {base} has only{' '}
                      {distinctIndexes.length === 1 ? 'itself' : `${distinctIndexes.length} different relatives`}.
                    </>
                  )}
                </p>
                <div className="ca-relatives">
                  {relatives.map((r, i) => (
                    <button
                      key={r.name}
                      type="button"
                      className="btn-theme ca-relative"
                      aria-pressed={i === variant}
                      onClick={() => chooseVariant(i)}
                    >
                      <span className="ca-relative-name">{r.name}</span> <span>{r.rule}</span>
                      {firstIndex(i) < i && <span className="ca-same"> (same)</span>}
                    </button>
                  ))}
                </div>
              </Section>

              <Section title="Properties" open={sections.about} onToggle={o => setSection('about', o)}>
                <p className="ca-hint">
                  Lit buttons with a check mark apply to this rule. Click any of them to learn more.
                </p>
                <div className="ca-category-grid">
                  {CATEGORIES.map(c => {
                    const on = c.applies(rule);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        className={`ca-category${on ? ' lit' : ''}`}
                        aria-haspopup="dialog"
                        onClick={() => setOpenCategory(c.id)}
                      >
                        <span className="ca-category-mark" aria-hidden="true">{on ? '✓' : ''}</span>
                        {c.label}
                        <span className="visually-hidden">{on ? ', applies' : ', does not apply'}</span>
                      </button>
                    );
                  })}
                </div>
              </Section>
            </div>
          </div>
        </section>
      </section>

      {category && (
        <CategoryDialog
          category={category}
          rule={rule}
          onClose={() => setOpenCategory(null)}
          onTry={r => {
            chooseRule(r);
            if (category.id.startsWith('class')) update({ start: 'random' });
            setOpenCategory(null);
          }}
          extra={category.id === 'neighbors' && neighborsOnly && !parity ? (
            <p>
              <button type="button" className="btn-theme primary" onClick={() => {
                update({ parity: true });
                setOpenCategory(null);
              }}>
                Color the two halves
              </button>
            </p>
          ) : undefined}
        />
      )}

      <section className="ca-sources" aria-labelledby="sources-heading">
        <h2 id="sources-heading">References</h2>
        <ReferenceList />
      </section>

      <p className="ca-back">
        <a href="/computing/turing-machines/">Next: Turing Machines and Busy Beavers</a> · <a href="/computing/">Back to all lessons</a>
      </p>
    </main>
  );
};

export default CellularAutomata;
