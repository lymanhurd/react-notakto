// Geometry of the Every start chart: one dot per start, across by start and up by steps.

/** Size of the canvas, in canvas pixels, and the margin around the dots. */
export const W = 1200;
export const H = 400;
export const PAD = 10;

/** Where the dot for start n is drawn on the Every start canvas, in canvas pixels (its center). */
export function dotCenter(n: number, steps: number, range: number, most: number): [number, number] {
  const size = range <= 1000 ? 3 : range <= 10_000 ? 2 : 1;
  const px = PAD + ((n - 1) / Math.max(1, range - 1)) * (W - 2 * PAD - size);
  const py = H - PAD - size - (steps / most) * (H - 2 * PAD - size);
  return [px + size / 2, py + size / 2];
}

/**
 * The start whose dot is nearest the point (x, y) in canvas pixels. sx and sy are how many screen pixels one
 * canvas pixel takes across and down, so the distance is the one the eye sees.
 */
export function nearestStart(
  steps: ArrayLike<number>, range: number, most: number, x: number, y: number, sx = 1, sy = 1,
): number {
  let best = 1;
  let bestD = Infinity;
  for (let n = 1; n <= range; n++) {
    const [px, py] = dotCenter(n, steps[n], range, most);
    const d = ((px - x) * sx) ** 2 + ((py - y) * sy) ** 2;
    if (d < bestD) {
      bestD = d;
      best = n;
    }
  }
  return best;
}

