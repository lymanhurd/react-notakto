import { useEffect, useMemo, useRef, useState } from 'react';
import '../../shared/theme.css';
import '../lesson.css';
import './ca.css';
import {
  PATTERNS, type Start, equivalents, evolve, initialRow, isAffine, isBijective,
  isLinear, isSurjective, linearFormula, mirror, complement, output, patternLabel, seedFromClock, toggleBit,
} from './logic';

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
}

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
  return {
    base: q.has('rule') && Number.isFinite(rule) ? clampRule(rule) : 30,
    variant: Math.max(0, variant),
    start: q.get('start') === 'random' ? 'random' : 'single',
    seed: q.has('seed') && Number.isInteger(seed) && seed >= 0 ? seed : seedFromClock(),
    cells: (RESOLUTIONS as readonly number[]).includes(cells) ? cells : DEFAULT_RESOLUTION,
  };
}

function writeUrl({ base, variant, start, seed, cells }: Settings) {
  const q = new URLSearchParams({ rule: String(base) });
  if (variant > 0) q.set('view', VARIANTS[variant]);
  if (start === 'random') {
    q.set('start', 'random');
    q.set('seed', String(seed));
  }
  if (cells !== DEFAULT_RESOLUTION) q.set('cells', String(cells));
  try {
    window.history.replaceState(null, '', `${window.location.pathname}?${q}`);
  } catch {
    // Not available in some test environments; the page works without it.
  }
}

/** Draw the rows on the canvas, one canvas pixel per cell; CSS scales it up crisply. */
function draw(canvas: HTMLCanvasElement, rows: Uint8Array[]) {
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return;
  const style = getComputedStyle(canvas);
  const on = style.getPropertyValue('--ca-on').trim() || '#18234a';
  const off = style.getPropertyValue('--ca-off').trim() || '#fffdf7';
  ctx.fillStyle = off;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = on;
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x]) ctx.fillRect(x, y, 1, 1);
  });
}

/** One neighborhood and the cell it produces, drawn as small squares. */
const Pattern = ({ p, value }: { p: number; value: number }) => (
  <span className="ca-pattern" aria-hidden="true">
    <span className="ca-triple">
      {[4, 2, 1].map(bit => <span key={bit} className={`ca-cell${p & bit ? ' on' : ''}`} />)}
    </span>
    <span className={`ca-cell ca-result${value ? ' on' : ''}`} />
    <span className="ca-bit">{value}</span>
  </span>
);

const CLASS_EXAMPLES: { rule: number; text: string }[] = [
  { rule: 32, text: 'Class I' },
  { rule: 108, text: 'Class II' },
  { rule: 30, text: 'Class III' },
  { rule: 110, text: 'Class IV' },
];

const CellularAutomata = () => {
  const [settings, setSettings] = useState(settingsFromUrl);
  const { base, variant, start, seed, cells } = settings;
  const rule = variantRule(base, variant);
  const [ruleDraft, setRuleDraft] = useState(String(rule));
  const [seedDraft, setSeedDraft] = useState(String(seed));
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const rowsCount = (cells + 1) / 2;
  const rows = useMemo(
    () => evolve(rule, initialRow(cells, start, seed), rowsCount),
    [rule, start, seed, cells, rowsCount],
  );

  useEffect(() => {
    if (canvasRef.current) draw(canvasRef.current, rows);
  }, [rows]);

  // Redraw when the color scheme changes, since the cell colors follow the theme.
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!media) return;
    const redraw = () => canvasRef.current && draw(canvasRef.current, rows);
    media.addEventListener?.('change', redraw);
    return () => media.removeEventListener?.('change', redraw);
  }, [rows]);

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
  const formula = linearFormula(rule);
  const binary = rule.toString(2).padStart(8, '0');
  const startText = start === 'single' ? 'a single cell' : `a random row (seed ${seed})`;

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
            width={cells}
            height={rowsCount}
            role="img"
            aria-label={`Rule ${rule} starting from ${startText}, ${cells} cells across and ${rowsCount} steps down.`}
          />
          <figcaption>
            Rule {rule} from {startText}. The left and right edges wrap around.
          </figcaption>
        </figure>

        <div className="ca-controls">
          <fieldset className="ca-group ca-rule">
            <legend>Rule</legend>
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
            </p>
            <div className="ca-bits" role="group" aria-label="Rule bits" aria-describedby="ca-bits-hint">
              {PATTERNS.map(p => {
                const value = output(rule, p);
                return (
                  <button
                    key={p}
                    type="button"
                    className="ca-bit-button"
                    aria-pressed={value === 1}
                    aria-label={`${patternLabel(p).split('').join(' ')} becomes ${value}`}
                    onClick={() => chooseRule(toggleBit(rule, p))}
                  >
                    <Pattern p={p} value={value} />
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="ca-group">
            <legend>Rules related to rule {base}</legend>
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
          </fieldset>

          <fieldset className="ca-group">
            <legend>Starting row</legend>
            <div className="ca-radios">
              <label>
                <input type="radio" name="ca-start" checked={start === 'single'} onChange={() => update({ start: 'single' })} />
                Single cell in the middle
              </label>
              <label>
                <input type="radio" name="ca-start" checked={start === 'random'} onChange={() => update({ start: 'random' })} />
                Random cells
              </label>
            </div>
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
                    if (e.target.value !== '' && Number.isInteger(n) && n >= 0) setSettings(s => ({ ...s, seed: n }));
                  }}
                  onBlur={() => setSeedDraft(String(seed))}
                />
                <button type="button" className="btn-theme" onClick={() => update({ seed: seedFromClock() })}>
                  New random seed
                </button>
                <p className="ca-hint">The same seed always gives the same starting row.</p>
              </div>
            )}
          </fieldset>

          <div className="ca-stack">
          <fieldset className="ca-group">
            <legend>Resolution</legend>
            <label className="ca-resolution">
              Cells across{' '}
              <select value={cells} onChange={e => update({ cells: Number(e.target.value) })}>
                {RESOLUTIONS.map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
          </fieldset>

          <div className="ca-group ca-properties" aria-live="polite">
            <h3>About rule {rule}</h3>
            <ul>
              <li>{isBijective(rule) ? 'Bijective (reversible)' : 'Not bijective'}</li>
              <li>{isSurjective(rule) ? 'Surjective (no Garden of Eden rows)' : 'Not surjective'}</li>
              <li>
                {isLinear(rule) ? `Linear: ${formula}` : isAffine(rule) ? `Affine: ${formula}` : 'Not linear'}
              </li>
            </ul>
          </div>
          </div>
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

      <p className="ca-back">
        <a href="/computing/">Back to all lessons</a>
      </p>
    </main>
  );
};

export default CellularAutomata;
