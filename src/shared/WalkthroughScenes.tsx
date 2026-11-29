// Small animated pictures for the "How to play" run-through (see walkthroughs.tsx).
// Each scene shows a position, with the pieces in this step's move animated.

import type { CSSProperties } from 'react';

// ---- Scenes -----------------------------------------------------

/** Rows (or piles) of stones; `take` lists the stones leaving from each row's right-hand end. */
export function RowsScene({ rows, take = [], labels }: {
  rows: number[];
  take?: { row: number; n: number }[];
  labels?: string[];
}) {
  return (
    <div className="tw-rows">
      {rows.map((count, r) => {
        const leaving = take.find(t => t.row === r)?.n ?? 0;
        return (
          <div className="tw-row" key={r}>
            <span className="tw-row-label">{labels?.[r] ?? `Row ${r + 1}`}</span>
            <span className="tw-stones">
              {Array.from({ length: count }, (_, i) => (
                <i key={i} className={`tw-stone${i >= count - leaving ? ' tw-going' : ''}`}
                  style={{ '--i': i - (count - leaving) } as CSSProperties} />
              ))}
              {count === 0 && <span className="tw-empty">empty</span>}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** Silver Dollar strip: star at the left, coins on squares; `move` slides one coin. */
export function StripScene({ squares, coins, move }: {
  squares: number;
  coins: number[];
  move?: { from: number; to: number };
}) {
  const shown = move ? coins.map(c => (c === move.from ? move.to : c)) : coins;
  return (
    <div className="tw-strip">
      <span className="tw-star">★</span>
      {Array.from({ length: squares }, (_, s) => (
        <span key={s} className="tw-square">
          {shown.includes(s) && (
            <i className={`tw-coin${move && s === move.to ? ' tw-sliding' : ''}`}
              style={move && s === move.to ? { '--d': move.from - move.to } as CSSProperties : undefined} />
          )}
        </span>
      ))}
    </div>
  );
}

/** Grundy groups of dots; `split` is the index of the group that just broke off to the right. */
export function GroupsScene({ groups, split }: { groups: number[]; split?: number }) {
  return (
    <div className="tw-groups">
      {groups.map((n, g) => (
        <span key={g} className={`tw-group${g === split ? ' tw-splitting' : ''}`}>
          {Array.from({ length: n }, (_, i) => <i key={i} className="tw-dot" />)}
        </span>
      ))}
    </div>
  );
}

/** Kayles pins: `down` are already knocked over, `knock` fall in this step. */
export function PinsScene({ count, down = [], knock = [] }: { count: number; down?: number[]; knock?: number[] }) {
  return (
    <div className="tw-pins">
      {Array.from({ length: count }, (_, p) => (
        <i key={p} className={`tw-pin${down.includes(p) ? ' tw-down' : knock.includes(p) ? ' tw-knocking' : ''}`} />
      ))}
    </div>
  );
}

/**
 * Chomp bar: `rows` are row lengths from the bottom up (the poison is bottom-left).
 * `bite` is the square chomped in this step; it and everything above and right of it go.
 */
export function ChompScene({ width, rows, bite }: { width: number; rows: number[]; bite?: { row: number; col: number } }) {
  const lines = rows.map((len, r) => ({ len, r })).reverse();
  return (
    <div className="tw-chomp" style={{ '--w': width } as CSSProperties}>
      {lines.map(({ len, r }) => Array.from({ length: width }, (_, c) => {
        if (c >= len) return <span key={`${r}-${c}`} className="tw-choc tw-gone" />;
        const eaten = bite && r >= bite.row && c >= bite.col;
        const poison = r === 0 && c === 0;
        return (
          <span key={`${r}-${c}`}
            className={`tw-choc${poison ? ' tw-poison' : ''}${eaten ? ' tw-eating' : ''}${
              bite && r === bite.row && c === bite.col ? ' tw-bite' : ''}`}>
            {poison ? '✕' : ''}
          </span>
        );
      }))}
    </div>
  );
}

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

/** One NoTakTo board; `placed` is the X added in this step. A completed line is drawn struck through. */
export function TicTacToeScene({ xs, placed }: { xs: number[]; placed?: number }) {
  const all = placed === undefined ? xs : [...xs, placed];
  const line = LINES.find(l => l.every(i => all.includes(i)));
  return (
    <div className={`tw-ttt${line ? ' tw-dead' : ''}`}>
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i} className={`tw-cell${line?.includes(i) ? ' tw-line' : ''}`}>
          {all.includes(i) && <b className={i === placed ? 'tw-new' : undefined}>X</b>}
        </span>
      ))}
    </div>
  );
}

/** Wythoff grid: the marker walks the given path of (pile A, pile B) squares to the corner. */
export function GridScene({ size, path }: { size: number; path: [number, number][] }) {
  const [a, b] = path[path.length - 1];
  return (
    <div className="tw-grid" style={{ '--n': size } as CSSProperties}>
      {Array.from({ length: size * size }, (_, k) => {
        const x = k % size;
        const y = size - 1 - Math.floor(k / size);
        const onPath = path.some(([px, py]) => px === x && py === y);
        return <span key={k} className={`tw-sq${x === 0 && y === 0 ? ' tw-corner' : ''}${onPath ? ' tw-path' : ''}`} />;
      })}
      <i className="tw-marker"
        style={{
          '--x': a, '--y': b,
          '--x0': path[0][0], '--y0': path[0][1],
          '--x1': path[1][0], '--y1': path[1][1],
          '--x2': path[2][0], '--y2': path[2][1],
        } as CSSProperties} />
    </div>
  );
}

/**
 * Race to 21 number track: `said` maps each number already said to who said it;
 * `placed` is the number said in this step.
 */
export function TrackScene({ target, cols, said, placed }: {
  target: number;
  cols: number;
  said: Record<number, 'you' | 'computer'>;
  placed?: { n: number; who: 'you' | 'computer' };
}) {
  return (
    <div className="tw-track" style={{ '--cols': cols } as CSSProperties}>
      {Array.from({ length: target }, (_, i) => {
        const n = i + 1;
        const who = placed?.n === n ? placed.who : said[n];
        return (
          <span key={n} className={`tw-num${who ? ` tw-${who}` : ''}${n === target ? ' tw-goal' : ''}`}>
            <b className={placed?.n === n ? 'tw-new' : undefined}>{n}</b>
          </span>
        );
      })}
    </div>
  );
}
