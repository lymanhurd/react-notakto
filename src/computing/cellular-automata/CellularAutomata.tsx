import { useEffect, useMemo, useRef, useState } from 'react';
import '../../shared/theme.css';
import '../lesson.css';
import './ca.css';
import {
  PATTERNS, type Flip, type Start, complement, evolveWithFlips, toggleFlip, dependsOn, equivalents, evolve, initialRow, isNeighborsOnly, mirror, output,
  patternLabel, rerandomizeParity, seedFromClock, toggleBit, usedPatterns,
} from './logic';
import { CATEGORIES, NEIGHBORS_ONLY, type CategoryId } from './categories';
import { CategoryDialog } from './CategoryDialog';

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

/** A group of settings whose body folds away to a one-line summary, like a toolbar. */
const Panel = ({ id, title, summary, open, onToggle, children }: {
  id: string; title: string; summary: React.ReactNode; open: boolean; onToggle: () => void; children: React.ReactNode;
}) => (
  <section className={`ca-panel${open ? '' : ' collapsed'}`} aria-labelledby={`${id}-heading`}>
    <h3 id={`${id}-heading`} className="ca-panel-head">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={onToggle}>
        <span className="ca-panel-title">{title}</span>
        <span className="ca-panel-summary">{summary}</span>
        <span className="ca-chevron" aria-hidden="true" />
      </button>
    </h3>
    <div id={id} className="ca-panel-body" hidden={!open}>{children}</div>
  </section>
);

type PanelId = 'rule' | 'display';
type SectionId = 'number' | 'related' | 'about' | 'size' | 'start' | 'flips' | 'halves';

interface Layout {
  panels: Record<PanelId, boolean>;
  sections: Record<SectionId, boolean>;
}

const LAYOUT_KEY = 'ca-layout';
const DEFAULT_LAYOUT: Layout = {
  panels: { rule: true, display: true },
  sections: { number: true, related: true, about: true, size: true, start: true, flips: false, halves: true },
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

const CLASS_EXAMPLES: { rule: number; text: string }[] = [
  { rule: 32, text: 'Class I' },
  { rule: 108, text: 'Class II' },
  { rule: 30, text: 'Class III' },
  { rule: 110, text: 'Class IV' },
];

const CellularAutomata = () => {
  const [settings, setSettings] = useState(settingsFromUrl);
  const { base, variant, start, seed, cells, parity, show, evenSeed, oddSeed, flips } = settings;
  const [highlight, setHighlight] = useState(true);
  const [flipDraft, setFlipDraft] = useState({ x: '', t: '' });
  const rule = variantRule(base, variant);
  const neighborsOnly = isNeighborsOnly(rule);
  // The halves only stay apart on a ring with an even number of cells, so add one cell when needed.
  const parityOn = parity && neighborsOnly;
  const width = parityOn && cells % 2 === 1 ? cells + 1 : cells;
  const [openCategory, setOpenCategory] = useState<CategoryId | null>(null);
  const [ruleDraft, setRuleDraft] = useState(String(rule));
  const [seedDraft, setSeedDraft] = useState(String(seed));
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [layout, setLayout] = useState<Layout>(() => {
    const saved = loadLayout();
    // A shared link with flipped cells opens the flip section so the flips are easy to find.
    return settings.flips.length ? { ...saved, sections: { ...saved.sections, flips: true } } : saved;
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
    if (x >= 0 && x < width && t >= 0 && t < rowsCount) flipCell(t, x);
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
  const shownIndex = firstIndex(variant);
  const nextVariant = distinctIndexes[(distinctIndexes.indexOf(shownIndex) + 1) % distinctIndexes.length];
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

  return (
    <main id="main" className="lesson-page ca-page">
      <p className="eyebrow">Computing in the Small · Lesson 1</p>
      <h1>Cellular Automata</h1>
      <p className="lesson-lead">
        Start with a row of cells, each one on or off. Give every cell the same simple rule for what it becomes next,
        based only on itself and its two neighbors. Each new row goes below the last, so the picture shows the whole
        history, with time running down the page.
      </p>

      <section className="ca-explorer" aria-labelledby="explorer-heading">
        <h2 id="explorer-heading" className="visually-hidden">Explorer</h2>

        <figure className="ca-figure">
          <canvas
            ref={canvasRef}
            className="ca-canvas"
            onClick={onCanvasClick}
            width={width}
            height={rowsCount}
            role="img"
            aria-label={`Rule ${rule} starting from ${startText}, ${width} cells across and ${rowsCount} steps down.`
              + (activeFlips.length ? ` ${activeFlips.length} ${activeFlips.length === 1 ? 'cell was' : 'cells were'} flipped by hand, changing ${changed} cells in all.` : '')
              + (parityOn ? ` ${show === 'both' ? 'Even cells are blue and odd cells orange' : `Only the ${show === 'even' ? 'blue (even)' : 'orange (odd)'} cells are shown`}.` : '')}
          />
          <figcaption>
            Rule {rule} from {startText}, {width} cells across and {rowsCount} steps down. The left and right edges
            wrap around. Click any cell to flip it and watch the change spread.
          </figcaption>
        </figure>

        <div className="ca-panels">
          <Panel
            id="ca-rule-panel"
            title="Rule"
            summary={<>Rule {rule} · <code>{binary}</code></>}
            open={panels.rule}
            onToggle={() => togglePanel('rule')}
          >
            <Section title="Rule number and bits" open={sections.number} onToggle={o => setSection('number', o)}>
              <div className="ca-rule-number">
                <label htmlFor="ca-rule-input">Rule number</label>
                <input
                  id="ca-rule-input"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={255}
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
              </div>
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
                This picture uses {usedCount === 8 ? 'all 8 bits' : `${usedCount} of the 8 bits`}.{' '}
                Rule {rule} {inputs.length === 0
                  ? 'ignores all three cells: its output is always the same.'
                  : `depends on ${listWords(inputs)}${inputs.length < 3 ? ` only` : ''}.`}
              </p>
            </Section>

            <Section title={`Rules related to rule ${base}`} open={sections.related} onToggle={o => setSection('related', o)}>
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
              <button
                type="button"
                className="btn-theme primary"
                disabled={distinctIndexes.length === 1}
                onClick={() => chooseVariant(nextVariant)}
              >
                Next related rule
              </button>
            </Section>

            <Section title={`About rule ${rule}`} open={sections.about} onToggle={o => setSection('about', o)}>
              <p className="ca-hint">
                Lit buttons with a check mark apply to rule {rule}. Click any of them to learn more.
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
          </Panel>

          <Panel
            id="ca-display-panel"
            title="Display"
            summary={displaySummary}
            open={panels.display}
            onToggle={() => togglePanel('display')}
          >
            <Section title="Size" open={sections.size} onToggle={o => setSection('size', o)}>
              <div className="ca-resolution">
                <label htmlFor="ca-cells-select">Cells per row</label>
                <select id="ca-cells-select" value={cells} onChange={e => update({ cells: Number(e.target.value), flips: [] })}>
                  {RESOLUTIONS.map(n => <option key={n} value={n}>{n}</option>)}
                </select>
                <span className="ca-size">{rowsCount} steps</span>
              </div>
              {width !== cells && (
                <p className="ca-hint">
                  Showing <strong>{width}</strong> cells per row: one is added so the two halves stay apart.
                </p>
              )}
            </Section>

            <Section title="Starting row" open={sections.start} onToggle={o => setSection('start', o)}>
              <fieldset className="ca-fieldset">
                <legend className="visually-hidden">Starting row</legend>
                <div className="ca-radios">
                  <label>
                    <input type="radio" name="ca-start" checked={start === 'single'} onChange={() => update({ start: 'single', evenSeed: null, oddSeed: null, flips: [] })} />
                    Single cell in the middle
                  </label>
                  <label>
                    <input type="radio" name="ca-start" checked={start === 'random'} onChange={() => update({ start: 'random', evenSeed: null, oddSeed: null, flips: [] })} />
                    Random cells
                  </label>
                </div>
              </fieldset>
              {start === 'random' && (
                <div className="ca-seed">
                  <label htmlFor="ca-seed-input">Seed</label>
                  <input
                    id="ca-seed-input"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={seedDraft}
                    onChange={e => {
                      setSeedDraft(e.target.value);
                      const n = Number(e.target.value);
                      if (e.target.value !== '' && Number.isInteger(n) && n >= 0) setSettings(s => ({ ...s, seed: n, flips: [] }));
                    }}
                    onBlur={() => setSeedDraft(String(seed))}
                  />
                  <button type="button" className="btn-theme" onClick={() => update({ seed: seedFromClock(), evenSeed: null, oddSeed: null, flips: [] })}>
                    New random seed
                  </button>
                  <p className="ca-hint">The same seed always gives the same starting row.</p>
                </div>
              )}
            </Section>

            <Section
              title="Flip cells"
              badge={activeFlips.length ? String(activeFlips.length) : undefined}
              open={sections.flips}
              onToggle={o => setSection('flips', o)}
            >
              <p className="ca-hint">
                Click a cell in the picture to switch it on or off, and every row below it is worked out again. Click
                it again to put it back. Or flip a cell by number:
              </p>
              <form
                className="ca-flip-form"
                onSubmit={e => {
                  e.preventDefault();
                  const x = Number(flipDraft.x);
                  const t = Number(flipDraft.t);
                  if (flipDraft.x !== '' && flipDraft.t !== '' && Number.isInteger(x) && Number.isInteger(t)
                    && x >= 0 && x < width && t >= 0 && t < rowsCount) flipCell(t, x);
                }}
              >
                <label>
                  Column{' '}
                  <input type="number" inputMode="numeric" min={0} max={width - 1} value={flipDraft.x}
                    onChange={e => setFlipDraft(d => ({ ...d, x: e.target.value }))} />
                </label>
                <label>
                  Step{' '}
                  <input type="number" inputMode="numeric" min={0} max={rowsCount - 1} value={flipDraft.t}
                    onChange={e => setFlipDraft(d => ({ ...d, t: e.target.value }))} />
                </label>
                <button type="submit" className="btn-theme">Flip cell</button>
              </form>
              <p className="ca-hint">Columns count from 0 at the left; step 0 is the top row.</p>
              <label className="ca-check">
                <input type="checkbox" checked={highlight} onChange={e => setHighlight(e.target.checked)} />
                Highlight what changed
              </label>
              {highlight && (
                <ul className="ca-legend">
                  <li><span className="ca-swatch diff-on" aria-hidden="true" /> Now on, was off</li>
                  <li><span className="ca-swatch diff-off" aria-hidden="true" /> Now off, was on</li>
                </ul>
              )}
              <p className="ca-flip-status" aria-live="polite">
                {activeFlips.length === 0
                  ? 'No cells flipped.'
                  : `${activeFlips.length} ${activeFlips.length === 1 ? 'cell' : 'cells'} flipped, ${changed} ${changed === 1 ? 'cell differs' : 'cells differ'} in all.`}
              </p>
              <button type="button" className="btn-theme" disabled={flips.length === 0} onClick={() => update({ flips: [] })}>
                Clear flipped cells
              </button>
            </Section>

            {neighborsOnly && (
              <Section title="Even and odd halves" open={sections.halves} onToggle={o => setSection('halves', o)}>
                <p className="ca-hint">
                  Rule {rule} is {NEIGHBORS_ONLY.toLowerCase()}, so the picture splits into two checkerboard halves
                  that never affect each other.
                </p>
                <label className="ca-check">
                  <input type="checkbox" checked={parity} onChange={e => update({ parity: e.target.checked })} />
                  Color the two halves
                </label>
                {parity && (
                  <>
                    <ul className="ca-legend">
                      <li><span className="ca-swatch even" aria-hidden="true" /> Blue: column + step is even</li>
                      <li><span className="ca-swatch odd" aria-hidden="true" /> Orange: column + step is odd</li>
                    </ul>
                    <div className="ca-radios ca-show" role="radiogroup" aria-label="Show">
                      {([['both', 'Both halves'], ['even', 'Blue half only'], ['odd', 'Orange half only']] as const).map(([v, text]) => (
                        <label key={v}>
                          <input type="radio" name="ca-show" checked={show === v} onChange={() => update({ show: v })} />
                          {text}
                        </label>
                      ))}
                    </div>
                    <div className="ca-reseed">
                      <button type="button" className="btn-theme" onClick={() => update({ evenSeed: seedFromClock() + 1 })}>
                        Re-randomize blue starting cells
                      </button>
                      <button type="button" className="btn-theme" onClick={() => update({ oddSeed: seedFromClock() + 2 })}>
                        Re-randomize orange starting cells
                      </button>
                      <button
                        type="button"
                        className="btn-theme"
                        disabled={evenSeed === null && oddSeed === null}
                        onClick={() => update({ evenSeed: null, oddSeed: null })}
                      >
                        Restore starting row
                      </button>
                    </div>
                    <p className="ca-hint">
                      Re-randomizing one color's starting cells redraws that whole color. The other color doesn't
                      change at all.
                    </p>
                  </>
                )}
              </Section>
            )}
          </Panel>
        </div>
      </section>

      <section className="ca-classes" aria-labelledby="classes-heading">
        <h2 id="classes-heading">Kinds of rules</h2>
        <p>
          <strong>Bijective</strong> rules can be run backwards: every row has exactly one row before it. Among the
          256 elementary rules only six are bijective, and they are dull: they shift the row left or right, leave it
          alone, or do one of those and swap on and off.
        </p>
        <p>
          <strong>Surjective</strong> rules can produce every possible row. A rule that isn't surjective has
          "Garden of Eden" rows that can only ever appear at the very start. Thirty of the elementary rules are
          surjective, including rule 30 and rule 90.
        </p>
        <p>
          <strong>Linear</strong> rules compute each new cell by adding some of its neighbors and ignoring carries
          (exclusive or). Rule 90, left XOR right, turns a single cell into Pascal's triangle with the even numbers
          left out, which is the Sierpinski triangle.
        </p>
        <p>
          Stephen Wolfram sorted the rules into four <strong>classes</strong> by how they behave from a random start.
          Try each one:
        </p>
        <ul className="ca-class-list">
          {CLASS_EXAMPLES.map(({ rule: r, text }) => (
            <li key={r}>
              <button type="button" className="btn-theme" onClick={() => {
                chooseRule(r);
                update({ start: 'random' });
              }}>
                {text}: rule {r}
              </button>{' '}
              {r === 32 && 'Everything dies out to a single uniform state.'}
              {r === 108 && 'The row settles into simple stable or repeating structures.'}
              {r === 30 && 'Patterns look random and never settle down.'}
              {r === 110 && 'Structures move and collide in complicated ways. Rule 110 can even simulate any computer.'}
            </li>
          ))}
        </ul>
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

      <p className="ca-back">
        <a href="/computing/">Back to all lessons</a>
      </p>
    </main>
  );
};

export default CellularAutomata;
