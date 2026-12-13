import { useEffect, useRef, useState } from 'react';
import { FOLDS, allowed, fmt, fmtAngle, foldOf, gap, isWhole, latticeFor, latticeNote, latticePoints, points, verdict, type LatticeKind } from './restriction';

/** One step t is this many SVG units; y is flipped so up is up. */
const T = 100;
const X = (x: number) => x * T;
const Y = (y: number) => -y * T;
/** How long a turn takes to play, and how long it holds still first. */
const PLAY_MS = 1600;
const HOLD = 0.25;

const calm = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('a11y-calm');

/** A point labelled P with a subscript, and a prime once it has been turned. */
const Dot = ({ x, y, n, dx = 0, className = '' }: { x: number; y: number; n: number; dx?: number; className?: string }) => {
  const turned = className.includes('turned');
  return (
    <g className={`restriction-point ${className}`}>
      <circle cx={X(x)} cy={Y(y)} r={turned ? 12 : 9} />
      <text x={X(x) + dx} y={Y(y) + (turned ? (y < 0.4 ? -48 : -22) : 36)} textAnchor="middle">
        P<tspan className="restriction-sub" dy={7}>{n}</tspan>{turned && <tspan dy={-7}>′</tspan>}
      </text>
    </g>
  );
};

/** The square or triangular lattice, drawn faintly behind the points once a turn lands on it. */
function Lattice({ kind }: { kind: LatticeKind }) {
  const pts = latticePoints(kind, -1.6, 4.6, 1.8);
  const near = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.abs(Math.hypot(a.x - b.x, a.y - b.y) - 1) < 1e-6;
  const edges: [number, number][] = [];
  pts.forEach((a, i) => pts.forEach((b, j) => { if (j > i && near(a, b)) edges.push([i, j]); }));
  return (
    <g className="restriction-lattice">
      {edges.map(([i, j]) => <line key={`${i}-${j}`} x1={X(pts[i].x)} y1={Y(pts[i].y)} x2={X(pts[j].x)} y2={Y(pts[j].y)} />)}
      {pts.map(q => <circle key={`${q.x},${q.y}`} cx={X(q.x)} cy={Y(q.y)} r={6} />)}
    </g>
  );
}

/** The picture: P₀ P₁ P₂ P₃, the two turned segments, and where the lattice needs its points on the new row. */
function Picture({ deg }: { deg: number }) {
  const p = points(deg);
  const g = gap(deg);
  const whole = isWhole(g);
  const h = p.A2.y;
  // Lattice points the row through P₀′ must have: P₀′ plus whole steps.
  const ticks = [];
  for (let k = -3; k <= 5; k++) ticks.push(p.A2.x + k);
  const r = (deg * Math.PI) / 180;
  const arc = (cx: number, from: number, sweep: 0 | 1) => {
    const s = 0.32;
    const ex = cx + s * Math.cos(from);
    const ey = s * Math.sin(from);
    return `M${X(cx + s * (sweep ? -1 : 1))} ${Y(0)} A${s * T} ${s * T} 0 0 ${sweep} ${X(ex)} ${Y(ey)}`;
  };
  const lattice = latticeFor(deg);
  // The deck's colours: an allowed turn's ends take the colour of its centres; a failed one is sienna.
  const fold = foldOf(deg);
  const ends = !whole ? 'misses' : fold && [2, 3, 4, 6].includes(fold) ? `fold-${fold}` : '';
  return (
    <>
      {lattice && <Lattice kind={lattice} />}
      <line className="restriction-row" x1={X(-1.6)} y1={Y(0)} x2={X(4.6)} y2={Y(0)} />
      {deg > 0 && h > 0.01 && !lattice && (
        <g className="restriction-new-row">
          <line x1={X(-1.6)} y1={Y(h)} x2={X(4.6)} y2={Y(h)} />
          {ticks.filter(x => x > -1.6 && x < 4.6).map(x => <circle key={x} cx={X(x)} cy={Y(h)} r={14} />)}
        </g>
      )}
      <line className="restriction-old" x1={X(0)} y1={Y(0)} x2={X(1)} y2={Y(0)} />
      <line className="restriction-old" x1={X(2)} y1={Y(0)} x2={X(3)} y2={Y(0)} />
      {deg > 0 && (
        <>
          <path className="restriction-arc" d={arc(1, Math.PI - r, 1)} />
          <path className="restriction-arc" d={arc(2, r, 0)} />
        </>
      )}
      <line className="restriction-turned" x1={X(1)} y1={Y(0)} x2={X(p.A2.x)} y2={Y(p.A2.y)} />
      <line className="restriction-turned" x1={X(2)} y1={Y(0)} x2={X(p.D2.x)} y2={Y(p.D2.y)} />
      {deg > 0 && h > 0.01 && Math.abs(g) > 0.01 && (
        <g className={`restriction-gap ${whole ? 'fits' : 'misses'}`}>
          <line x1={X(p.A2.x)} y1={Y(h) - 56} x2={X(p.D2.x)} y2={Y(h) - 56} />
          <line x1={X(p.A2.x)} y1={Y(h) - 64} x2={X(p.A2.x)} y2={Y(h) - 48} />
          <line x1={X(p.D2.x)} y1={Y(h) - 64} x2={X(p.D2.x)} y2={Y(h) - 48} />
          <text x={X((p.A2.x + p.D2.x) / 2)} y={Y(h) - 66} textAnchor="middle">{fmt(Math.abs(g))} {whole ? '✓' : '✗'}</text>
        </g>
      )}
      <Dot {...p.A} n={0} />
      <Dot {...p.B} n={1} />
      <Dot {...p.C} n={2} />
      <Dot {...p.D} n={3} />
      {deg > 0 && <Dot {...p.A2} n={0} dx={g < 0.05 && g > -0.05 ? -26 : 0} className={`turned ${ends}`} />}
      {deg > 0 && <Dot {...p.D2} n={3} dx={g < 0.05 && g > -0.05 ? 26 : 0} className={`turned ${ends}`} />}
    </>
  );
}

const COLOR_NAMES: Record<number, string> = { 2: 'gold', 3: 'green', 4: 'teal', 6: 'purple' };

/** The caption under the picture: the lattice drawn, or what the rings mean, and the colour of the moved ends. */
function legend(deg: number, playing: boolean): string {
  if (playing || deg === 0) return '\u00a0';
  const lattice = latticeFor(deg);
  const n = foldOf(deg);
  const color = !allowed(deg) ? 'The moved ends are sienna (orange-brown): they miss the lattice.'
    : n && COLOR_NAMES[n] ? `The moved ends are ${COLOR_NAMES[n]}, the colour for ${n}-fold centres.` : '';
  const back = lattice ? latticeNote(lattice) : deg < 180 ? 'Grey rings mark where the lattice would need points, whole steps from P₀′.' : '';
  return `${back} ${color}`.trim();
}

/** Pick a turn; watch the outer segments swing towards each other; see whether P₀′P₃′ is a whole number of steps. */
const RestrictionDemo = () => {
  const [deg, setDeg] = useState(72);
  const [shown, setShown] = useState(72);
  const [playing, setPlaying] = useState(false);
  const frame = useRef(0);

  const play = (target: number) => {
    cancelAnimationFrame(frame.current);
    setDeg(target);
    if (calm()) { setShown(target); setPlaying(false); return; }
    setPlaying(true);
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / PLAY_MS);
      const u = t < HOLD ? 0 : (t - HOLD) / (1 - HOLD);
      const ease = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
      setShown(target * ease);
      if (t < 1) frame.current = requestAnimationFrame(step);
      else setPlaying(false);
    };
    frame.current = requestAnimationFrame(step);
  };
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const slide = (v: number) => {
    cancelAnimationFrame(frame.current);
    setPlaying(false);
    setDeg(v);
    setShown(v);
  };

  const fold = foldOf(deg);
  const text = verdict(deg);
  const lattice = playing ? null : latticeFor(deg);

  return (
    <div className="restriction-demo">
      <div className="restriction-folds" role="group" aria-label="Turns to try">
        {FOLDS.map(n => {
          const a = 360 / n;
          return (
            <button key={n} type="button" className="btn-theme" aria-pressed={fold === n} onClick={() => play(a)}>
              {n}-fold <span className="restriction-fold-angle">{fmtAngle(Number(a.toFixed(2)))}</span>
              {fold === n && !playing && <span aria-hidden="true">{allowed(a) ? ' ✓' : ' ✗'}</span>}
            </button>
          );
        })}
      </div>

      <svg className="restriction-picture" viewBox="-170 -200 640 250" role="img"
        aria-label={playing ? `The outer segments turning by ${fmtAngle(deg)}.` : `Points P₀, P₁, P₂ and P₃ in a row, one step apart. P₀ turned about P₁ and P₃ turned about P₂, the other way. ${text}${lattice ? ` ${latticeNote(lattice)}` : ''}`}>
        <Picture deg={shown} />
      </svg>
      <p className="frieze-legend restriction-legend">
        {legend(deg, playing)}
      </p>

      <div className="restriction-slider">
        <label htmlFor="restriction-angle">Angle of turn</label>
        <input id="restriction-angle" type="range" min={0} max={180} step={1} value={Math.round(deg)}
          aria-valuetext={fmtAngle(Number(deg.toFixed(2)))} onChange={e => slide(Number(e.target.value))} />
        <span className="restriction-angle" aria-hidden="true">{fmtAngle(Number(deg.toFixed(2)))}</span>
        <button type="button" className="btn-theme" onClick={() => play(deg)}>Replay</button>
      </div>

      <p className={`letter-feedback ${playing ? '' : allowed(deg) ? 'right' : 'wrong'}`} role="status" aria-live={playing ? 'off' : 'polite'}>
        {playing ? `Turning by ${fmtAngle(Number(deg.toFixed(2)))}…` : text}
      </p>
    </div>
  );
};

export default RestrictionDemo;
