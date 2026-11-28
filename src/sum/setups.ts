/** Starting setups for a game sum: the packet's boards, and links like ?games=kayles:7,chomp:3x4. */
import { gameInfo, isGameId } from './components';
import type { Setup } from './components';

/** The packet's Part 6, "The Grand Tournament": the same boards, ready to play. */
export const TOURNAMENT: { label: string; setups: Setup[] }[] = [
  { label: 'Board A', setups: [
    { game: 'grundy', a: 8, b: 0 }, { game: 'kayles', a: 5, b: 0 }, { game: 'chomp', a: 2, b: 3 }] },
  { label: 'Board B', setups: [
    { game: 'grundy', a: 13, b: 0 }, { game: 'kayles', a: 6, b: 0 },
    { game: 'chomp', a: 3, b: 5, shape: [5, 1, 1] }, { game: 'nim', a: 3, b: 0 }] },
  { label: 'Board C', setups: [
    { game: 'grundy', a: 10, b: 0 }, { game: 'kayles', a: 4, b: 0 }, { game: 'chomp', a: 2, b: 4 }] },
  { label: 'Boss Challenge', setups: [
    { game: 'grundy', a: 15, b: 0 }, { game: 'kayles', a: 9, b: 0 },
    { game: 'chomp', a: 2, b: 5, shape: [5, 4] }, { game: 'chomp', a: 4, b: 3, shape: [3, 1, 1, 1] }] },
];

// Links: ?games=kayles:7,chomp:3x4,chomp:5.1.1 (a Chomp shape is its row lengths, bottom first).

export function encode(s: Setup): string {
  if (s.shape) return `${s.game}:${s.shape.join('.')}`;
  return gameInfo(s.game).b ? `${s.game}:${s.a}x${s.b}` : `${s.game}:${s.a}`;
}

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

export function sanitize(s: Setup): Setup {
  const info = gameInfo(s.game);
  const out: Setup = {
    game: s.game,
    a: clamp(Math.round(s.a), info.a.min, info.a.max),
    b: info.b ? clamp(Math.round(s.b), info.b.min, info.b.max) : 0,
  };
  if (s.game === 'chomp' && s.shape) {
    const shape = s.shape.map(n => clamp(Math.round(n), 0, 8)).filter(n => n > 0).slice(0, 5);
    const ok = shape.length > 0 && shape.every((n, i) => i === 0 || n <= shape[i - 1]) && shape.reduce((a, b) => a + b) > 1;
    if (ok) return { ...out, a: shape.length, b: shape[0], shape };
  }
  // Wythoff at (0, 0) and Chomp 1 × 1 would be games with no moves at all.
  if (s.game === 'wythoff' && out.a === 0 && out.b === 0) out.a = 1;
  return out;
}

export function decode(text: string): Setup | null {
  const [game, size = ''] = text.split(':');
  if (!isGameId(game)) return null;
  if (game === 'chomp' && size.includes('.')) {
    return sanitize({ game, a: 0, b: 0, shape: size.split('.').map(Number) });
  }
  const [a, b] = size.split('x').map(Number);
  const start = gameInfo(game).start;
  return sanitize({ game, a: Number.isFinite(a) ? a : start.a, b: Number.isFinite(b) ? b : start.b });
}

