// The crystallographic restriction, measured with four lattice points in a row.
//
// P₀, P₁, P₂, P₃ sit one shortest step t apart. Turning P₀ about P₁ by θ (clockwise) and P₃ about P₂ by
// θ the other way lifts both to the same height, so P₀′P₃′ is horizontal. Its signed length, in
// units of t, is 1 + 2 cos θ, and it must be a whole number of t for a lattice to allow the turn.

/** The signed length of P₀′P₃′ in units of t: positive when P₃′ is still to the right of P₀′. */
export const gap = (deg: number) => 1 + 2 * Math.cos((deg * Math.PI) / 180);

/** Whether a number is whole, allowing for rounding in the cosine. */
export const isWhole = (x: number) => Math.abs(x - Math.round(x)) < 1e-9;

/** Whether a lattice can have a turn by this angle. */
export const allowed = (deg: number) => isWhole(gap(deg));

/** Where the four points and the two turned ones are, with t = 1 and y pointing up. */
export function points(deg: number) {
  const r = (deg * Math.PI) / 180;
  return {
    A: { x: 0, y: 0 }, B: { x: 1, y: 0 }, C: { x: 2, y: 0 }, D: { x: 3, y: 0 },
    A2: { x: 1 - Math.cos(r), y: Math.sin(r) },
    D2: { x: 2 + Math.cos(r), y: Math.sin(r) },
  };
}

/** The lattice that has a turn: square for quarter turns, triangular (isometric) for thirds and sixths. */
export type LatticeKind = 'square' | 'triangular';

export function latticeFor(deg: number): LatticeKind | null {
  if (Math.abs(deg - 90) < 1e-9) return 'square';
  if (Math.abs(deg - 60) < 1e-9 || Math.abs(deg - 120) < 1e-9) return 'triangular';
  return null;
}

/** The lattice points in a window, with t = 1 and the row P₀ P₁ P₂ P₃ on y = 0. */
export function latticePoints(kind: LatticeKind, xMin: number, xMax: number, yMax: number) {
  const pts: { x: number; y: number }[] = [];
  const dy = kind === 'square' ? 1 : Math.sqrt(3) / 2;
  for (let j = 0; j * dy <= yMax + 1e-9; j++) {
    const shift = kind === 'square' ? 0 : (j % 2) / 2;
    for (let i = Math.ceil(xMin - shift); i + shift <= xMax; i++) pts.push({ x: i + shift, y: j * dy });
  }
  return pts;
}

/** A sentence about the lattice drawn behind the points. */
export const latticeNote = (kind: LatticeKind) => kind === 'square'
  ? 'Behind the points is a square lattice: a quarter turn about any of its points carries it onto itself.'
  : 'Behind the points is a triangular (isometric) lattice: a turn by 60° or 120° about any of its points carries it onto itself.';

/** n-fold turns to try, from 2-fold up. */
export const FOLDS = [2, 3, 4, 5, 6, 7, 8, 10, 12];

/** An angle written for reading: 72°, or 51.43° for a 7-fold turn. */
export const fmtAngle = (deg: number) => `${Number.isInteger(deg) ? deg : deg.toFixed(2)}°`;

/** A number written to three places, without a stray minus zero. */
export const fmt = (x: number) => {
  const s = isWhole(x) ? String(Math.round(x) || 0) : x.toFixed(3);
  return s.replace('-', '−');
};

/** The fold of a turn, when the angle is 360/n for a whole n. */
export const foldOf = (deg: number) => (deg > 0 && isWhole(360 / deg) ? Math.round(360 / deg) : null);

/** What the picture shows, in words, for the status line and the picture's description. */
export function verdict(deg: number): string {
  const g = gap(deg);
  const n = foldOf(deg);
  const turn = `Turning by ${fmtAngle(deg)}${n ? ` (a ${n}-fold turn)` : ''}`;
  const len = `P₀′P₃′ = 1 + 2 cos ${fmtAngle(deg)} = ${fmt(g)} ${fmt(g) === '1' || fmt(g) === '−1' ? 'step' : 'steps'}`;
  if (deg === 0) return `${turn} moves nothing: ${len}.`;
  if (!isWhole(g)) {
    return `${turn}: ${len}. That is not a whole number of steps, so no lattice has this turn.`;
  }
  const k = Math.round(g);
  const where = k === 0 ? ' P₀′ and P₃′ land on the same point.'
    : k < 0 ? ' P₃′ ends up one step to the left of P₀′.' : '';
  return `${turn}: ${len}, a whole number of steps, so a lattice can have this turn.${where}`;
}
