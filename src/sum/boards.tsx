/**
 * Compact, playable boards for each game in a sum. They use the same pieces,
 * CSS classes and keyboard conventions as the full games: arrow keys move
 * between pieces (useBoardNav), D describes the board, and pieces carry
 * aria-disabled (not disabled) while it isn't the player's turn.
 */
import { useState } from 'react';
import type { ReactNode } from 'react';
import { BoardDescription } from '../shared/GameParts';
import { useBoardNav } from '../shared/useBoardNav';
import { useBoardDescription } from '../shared/useBoardDescription';
import { keyboardFocus } from '../shared/keyboardFocus';
import { CoinFace } from '../silver/CoinFace';
import * as kayles from '../kayles/logic';
import * as grundy from '../grundy/logic';
import * as chomp from '../chomp/logic';
import * as silver from '../silver/logic';
import { describePosition, sameMove } from './components';
import type { CompMove, Component } from './components';

export interface BoardProps {
  comp: Component;
  /** e.g. "Game A", used in labels. */
  name: string;
  /** Prefix for element ids. */
  id: string;
  interactive: boolean;
  pending: CompMove | null;
  hint: CompMove | null;
  onPlay: (move: CompMove) => void;
}

/** Event handlers shared by every piece: preview on hover or keyboard focus, play on click. */
function pieceProps(move: CompMove, setHover: (m: CompMove | null) => void, p: BoardProps) {
  return {
    'aria-disabled': !p.interactive,
    onMouseEnter: () => setHover(move),
    onMouseLeave: () => setHover(null),
    onFocus: (e: React.FocusEvent<HTMLElement>) => { if (keyboardFocus(e.currentTarget)) setHover(move); },
    onBlur: () => setHover(null),
    onClick: () => { if (p.interactive) { setHover(null); p.onPlay(move); } },
  };
}

/** Wraps a board with its spoken description and arrow-key navigation. */
function Frame({ p, label, className, children, style }: {
  p: BoardProps; label: string; className: string; children: ReactNode; style?: React.CSSProperties;
}) {
  const text = `${p.name}: ${describePosition(p.comp)}`;
  const { describe, spoken } = useBoardDescription(text);
  const ref = useBoardNav(describe);
  return (
    <>
      <BoardDescription id={`${p.id}-text`} text={text} spoken={spoken} onDescribe={describe} />
      <div ref={ref} className={className} role="group" aria-label={`${p.name}: ${label}`}
        aria-describedby={`${p.id}-text`} data-board style={style}>
        {children}
      </div>
    </>
  );
}

const hintNote = (on: boolean) => (on ? ', hint' : '');

// ---- Nim ------------------------------------------------------

function NimPile(p: BoardProps & { comp: Extract<Component, { game: 'nim' }> }) {
  const [hover, setHover] = useState<CompMove | null>(null);
  const n = p.comp.pile;
  const shown = (m: CompMove | null, i: number) => m?.game === 'nim' && i >= m.left;
  return (
    <Frame p={p} label="Nim pile" className="sum-board nim-board">
      <div className="nim-row">
        <div className="nim-row-label">
          <span className="nim-row-name">Pile</span>
          <span className="nim-row-count">{n === 0 ? 'empty' : n}</span>
        </div>
        <div className="nim-stones">
          <span className="nim-cluster">
          {Array.from({ length: n }, (_, i) => {
            const move: CompMove = { game: 'nim', left: i };
            const classes = ['nim-stone'];
            if (shown(p.pending, i)) classes.push('pending');
            else if (p.interactive && shown(hover, i)) classes.push('preview');
            if (shown(p.hint, i)) classes.push('hint');
            const take = n - i;
            return (
              <button key={i} type="button" className={classes.join(' ')} data-row={0} data-col={i}
                aria-label={`Take ${take} ${take === 1 ? 'stone' : 'stones'}${hintNote(sameMove(p.hint, move))}`}
                {...pieceProps(move, setHover, p)} />
            );
          })}
          </span>
        </div>
      </div>
    </Frame>
  );
}

// ---- Kayles ---------------------------------------------------

type Segment = { kind: 'run'; start: number; length: number } | { kind: 'down'; index: number };

function segments(pins: kayles.Pins): Segment[] {
  const out: Segment[] = [];
  let i = 0;
  while (i < pins.length) {
    if (!pins[i]) out.push({ kind: 'down', index: i++ });
    else {
      const start = i;
      while (i < pins.length && pins[i]) i++;
      out.push({ kind: 'run', start, length: i - start });
    }
  }
  return out;
}

function KaylesRow(p: BoardProps & { comp: Extract<Component, { game: 'kayles' }> }) {
  const [hover, setHover] = useState<CompMove | null>(null);
  const pins = p.comp.pins;
  const covers = (m: CompMove | null, i: number) =>
    m?.game === 'kayles' && i >= m.knock.index && i < m.knock.index + m.knock.count;
  const isPair = (m: CompMove | null, i: number) => m?.game === 'kayles' && m.knock.count === 2 && m.knock.index === i;
  const preview = p.interactive ? hover : null;
  return (
    <Frame p={p} label="Kayles pins" className="sum-board kayles-board">
      {segments(pins).map(seg => seg.kind === 'down' ? (
        <span key={`d${seg.index}`} className="kayles-down" aria-hidden="true"><span className="dot down" /></span>
      ) : (
        <div key={`r${seg.start}`} className="kayles-run">
          <div className="kayles-pins">
            {Array.from({ length: seg.length }, (_, k) => {
              const i = seg.start + k;
              const single: CompMove = { game: 'kayles', knock: { index: i, count: 1 } };
              const pair: CompMove = { game: 'kayles', knock: { index: i, count: 2 } };
              const pin = ['dot', 'pin'];
              if (covers(p.pending, i)) pin.push('pending');
              else if (covers(preview, i)) pin.push('preview');
              if (covers(p.hint, i)) pin.push('hint');
              const link = ['link'];
              if (isPair(p.pending, i)) link.push('pending');
              else if (isPair(preview, i)) link.push('preview');
              if (isPair(p.hint, i)) link.push('hint');
              return (
                <span key={i} className="kayles-slot">
                  <button type="button" className={pin.join(' ')} data-row={0} data-col={2 * i}
                    aria-label={`Knock down pin ${i + 1}${hintNote(sameMove(p.hint, single))}`}
                    {...pieceProps(single, setHover, p)} />
                  {k < seg.length - 1 && (
                    <button type="button" className={link.join(' ')} data-row={0} data-col={2 * i + 1}
                      aria-label={`Knock down pins ${i + 1} and ${i + 2}${hintNote(sameMove(p.hint, pair))}`}
                      {...pieceProps(pair, setHover, p)} />
                  )}
                </span>
              );
            })}
          </div>
          <div className="group-label"><span>{seg.length}</span></div>
        </div>
      ))}
      {kayles.isGameOver(pins) && <p className="kayles-empty">All pins are down.</p>}
    </Frame>
  );
}

// ---- Grundy's Game --------------------------------------------

function GrundyDots(p: BoardProps & { comp: Extract<Component, { game: 'grundy' }> }) {
  const [hover, setHover] = useState<CompMove | null>(null);
  const groups = p.comp.groups;
  return (
    <Frame p={p} label="Grundy's Game dots" className="sum-board grundy-board">
      {groups.map((n, g) => {
        const dead = n < grundy.MIN_DOTS;
        return (
          <div key={`${g}-${n}`} className={`grundy-group${dead ? ' dead' : ''}`}>
            <div className="grundy-dots">
              {Array.from({ length: n }, (_, k) => {
                const move: CompMove = { game: 'grundy', split: { group: g, left: k } };
                const legal = k > 0 && grundy.canSplit(n, k);
                const classes = ['gap-btn'];
                if (sameMove(p.pending, move)) classes.push('pending');
                else if (p.interactive && sameMove(hover, move)) classes.push('preview');
                if (sameMove(p.hint, move)) classes.push('hint');
                if (!legal) classes.push('equal');
                return (
                  <span key={k} className="grundy-slot">
                    {k > 0 && (legal ? (
                      <button type="button" className={classes.join(' ')} data-row={g} data-col={k}
                        aria-label={`Split ${n} into ${k} and ${n - k}${hintNote(sameMove(p.hint, move))}`}
                        {...pieceProps(move, setHover, p)} />
                    ) : (
                      <button type="button" className={classes.join(' ')} disabled
                        aria-label={`Can't split ${n} into equal halves`} />
                    ))}
                    <span className="dot" aria-hidden="true" />
                  </span>
                );
              })}
            </div>
            <div className="group-label"><span>{n}</span></div>
          </div>
        );
      })}
    </Frame>
  );
}

// ---- Chomp ----------------------------------------------------

function ChompBar(p: BoardProps & { comp: Extract<Component, { game: 'chomp' }> }) {
  const [hover, setHover] = useState<CompMove | null>(null);
  const { board, cols } = p.comp;
  const bite = (m: CompMove | null) => (m?.game === 'chomp' ? m.bite : null);
  const rows = Array.from({ length: board.length }, (_, i) => board.length - 1 - i);
  return (
    <Frame p={p} label="Chocolate bar" className="sum-board ch-board"
      style={{ '--cols': cols } as React.CSSProperties}>
      {rows.map(row => (
        <div key={row} className="ch-row" role="group" aria-label={`Row ${row + 1}`}>
          {Array.from({ length: cols }, (_, col) => {
            const sq = { row, col };
            if (!chomp.hasSquare(board, sq)) return <span key={col} className="ch-cell eaten" aria-hidden="true" />;
            if (chomp.isPoison(sq)) {
              return <span key={col} className="ch-cell poison" role="img" aria-label="Poisoned square">X</span>;
            }
            const move: CompMove = { game: 'chomp', bite: sq };
            const classes = ['ch-cell', 'square'];
            if (chomp.inBite(bite(p.pending), row, col)) classes.push('pending');
            else if (p.interactive && chomp.inBite(bite(hover), row, col)) classes.push('preview');
            if (chomp.inBite(bite(p.hint), row, col)) classes.push('hint');
            if (sameMove(p.hint, move)) classes.push('hint-target');
            const size = chomp.biteSize(board, sq);
            return (
              <button key={col} type="button" className={classes.join(' ')}
                data-row={board.length - 1 - row} data-col={col}
                aria-label={`Bite at row ${row + 1}, column ${col + 1}: eats ${size} ${size === 1 ? 'square' : 'squares'}${hintNote(sameMove(p.hint, move))}`}
                {...pieceProps(move, setHover, p)} />
            );
          })}
        </div>
      ))}
    </Frame>
  );
}

// ---- Silver Dollar --------------------------------------------

function SilverStrip(p: BoardProps & { comp: Extract<Component, { game: 'silver' }> }) {
  const [selected, setSelected] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const { coins, squares } = p.comp;
  const live = selected !== null && coins.includes(selected) && p.interactive ? selected : null;
  const targets = new Set(live === null ? [] : silver.destinations(coins, live));
  const pending = p.pending?.game === 'silver' ? p.pending.move : null;
  const hint = p.hint?.game === 'silver' ? p.hint.move : null;

  function clickCoin(s: number) {
    if (!p.interactive || silver.destinations(coins, s).length === 0) return;
    setSelected(s === live ? null : s);
  }

  function moveTo(to: number) {
    if (live === null) return;
    setSelected(null);
    setHover(null);
    p.onPlay({ game: 'silver', move: { from: live, to } });
  }

  return (
    <Frame p={p} label="Coin strip" className="sum-board strip-scroll">
      <div className="strip" style={{ gridTemplateColumns: `auto repeat(${squares}, var(--cell))`, '--squares': squares } as React.CSSProperties}>
        <span className="star" style={{ gridRow: 1 }} aria-label="Star end">★</span>
        {Array.from({ length: squares }, (_, s) => {
          const cell = ['cell'];
          if (targets.has(s)) cell.push('target');
          if (targets.has(s) && hover === s) cell.push('hovered');
          if (pending?.to === s) cell.push('pending-target');
          if (hint?.to === s) cell.push('hint-target');
          const coin = ['coin', 'quarter'];
          if (s === live) coin.push('selected');
          if (pending?.from === s) coin.push('pending');
          if (hint?.from === s) coin.push('hint');
          if (silver.destinations(coins, s).length === 0) coin.push('stuck');
          return (
            <div key={s} className={cell.join(' ')}>
              {coins.includes(s) ? (
                <button type="button" className={coin.join(' ')} data-row={0} data-col={s}
                  aria-disabled={!p.interactive} aria-pressed={s === live}
                  aria-label={`Coin on square ${s + 1}${hint?.from === s ? ', hint: move this coin' : ''}`}
                  onClick={() => clickCoin(s)}>
                  <CoinFace kind="quarter" />
                </button>
              ) : targets.has(s) ? (
                <button type="button" className="target-btn" data-row={0} data-col={s}
                  aria-label={`Slide to square ${s + 1}${hint && hint.from === live && hint.to === s ? ', hint' : ''}`}
                  onMouseEnter={() => setHover(s)} onMouseLeave={() => setHover(null)}
                  onFocus={e => keyboardFocus(e.currentTarget) && setHover(s)} onBlur={() => setHover(null)}
                  onClick={() => moveTo(s)} />
              ) : null}
            </div>
          );
        })}
        {Array.from({ length: squares }, (_, s) => (
          <span key={`n${s}`} className="cell-number" style={{ gridColumn: s + 2, gridRow: 2 }}>{s + 1}</span>
        ))}
      </div>
    </Frame>
  );
}

// ---- Wythoff's Nim --------------------------------------------

function WythoffPiles(p: BoardProps & { comp: Extract<Component, { game: 'wythoff' }> }) {
  const [hover, setHover] = useState<CompMove | null>(null);
  const pos = p.comp.pos;
  const to = (m: CompMove | null) => (m?.game === 'wythoff' ? m.to : null);
  const shown = to(p.pending) ?? (p.interactive ? to(hover) : null) ?? to(p.hint);
  const shownClass = p.pending ? 'pending' : p.interactive && hover ? 'preview' : 'hint';
  const takenA = shown ? pos.a - shown.a : 0;
  const takenB = shown ? pos.b - shown.b : 0;
  // A move takes from pile A only, pile B only, or the same number from both (the links).
  const both = takenA > 0 && takenA === takenB ? takenA : 0;
  const only = { a: takenB === 0 ? takenA : 0, b: takenA === 0 ? takenB : 0 };

  function stones(name: 'a' | 'b', navRow: number) {
    const n = pos[name];
    const taken = only[name];
    return (
      <div className="wy-pile-row">
        <span className="wy-pile-label">
          <span className="wy-pile-name">Pile {name.toUpperCase()}</span>
          <span className="wy-pile-count">{n}</span>
        </span>
        <span className={`wy-stones pile-${name}`}>
          {Array.from({ length: n }, (_, i) => {
            const take = i + 1;
            const move: CompMove = { game: 'wythoff', to: name === 'a' ? { a: pos.a - take, b: pos.b } : { a: pos.a, b: pos.b - take } };
            const classes = ['nim-stone', 'wy-stone'];
            if (i < taken) classes.push(shownClass);
            return (
              <button key={i} type="button" className={classes.join(' ')} data-row={navRow} data-col={i}
                aria-label={`Take ${take} from pile ${name.toUpperCase()}${hintNote(sameMove(p.hint, move))}`}
                {...pieceProps(move, setHover, p)} />
            );
          })}
          {n === 0 && <span className="wy-empty">empty</span>}
        </span>
      </div>
    );
  }

  return (
    <Frame p={p} label="Wythoff piles" className="sum-board wy-piles">
      {stones('a', 0)}
      <div className="wy-pile-row wy-links-row">
        <span className="wy-pile-label wy-links-label">Both</span>
        <span className="wy-stones">
          {Array.from({ length: Math.min(pos.a, pos.b) }, (_, i) => {
            const move: CompMove = { game: 'wythoff', to: { a: pos.a - i - 1, b: pos.b - i - 1 } };
            const classes = ['wy-link'];
            if (i < both) classes.push(shownClass);
            return (
              <button key={i} type="button" className={classes.join(' ')} data-row={1} data-col={i}
                aria-label={`Take ${i + 1} from both piles${hintNote(sameMove(p.hint, move))}`}
                {...pieceProps(move, setHover, p)} />
            );
          })}
        </span>
      </div>
      {stones('b', 2)}
    </Frame>
  );
}

// ---- Dispatcher -----------------------------------------------

export function PartBoard(p: BoardProps) {
  const c = p.comp;
  switch (c.game) {
    case 'nim': return <NimPile {...p} comp={c} />;
    case 'kayles': return <KaylesRow {...p} comp={c} />;
    case 'grundy': return <GrundyDots {...p} comp={c} />;
    case 'chomp': return <ChompBar {...p} comp={c} />;
    case 'silver': return <SilverStrip {...p} comp={c} />;
    case 'wythoff': return <WythoffPiles {...p} comp={c} />;
  }
}
