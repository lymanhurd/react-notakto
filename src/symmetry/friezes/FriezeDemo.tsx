import { useEffect, useState, type CSSProperties } from 'react';
import { LETTER_PATHS } from '../letters/letters';
import {
  CENTER, FRIEZES, GROUPS, MOVES, QUESTIONS, type Frieze, type FriezeGroup, type MoveId, type Orientation, type Question,
  groupHint, groupOf, isSymmetry, moveInfo, moveResult, motifAt,
} from './friezes';

/** Each cell is 100 units wide; the view shows cells 0 to 8, with the centre cell in the middle. */
const CELL = 100;
const VIEW_CELLS = 9;
/** Cells drawn beyond the view on each side, so a moved copy still fills it. */
const EXTRA = 9;
const MID_Y = 50;
const ON_X = CENTER * CELL + CELL / 2;
const BETWEEN_X = (CENTER + 1) * CELL;

const ORIENT: Record<Orientation, string> = {
  0: '',
  1: ' translate(100 0) scale(-1 1)',
  2: ' translate(0 100) scale(1 -1)',
  3: ' rotate(180 50 50)',
};

/** The CSS transform (and its origin, in SVG units) that carries the strip through a move. */
function moveTransform(f: Frieze, id: MoveId): CSSProperties {
  const p = f.motifs.length;
  switch (id) {
    case 'slide': return { transform: `translateX(${p * CELL}px)` };
    case 'vOn': return { transformOrigin: `${ON_X}px ${MID_Y}px`, transform: 'scaleX(-1)' };
    case 'vBetween': return { transformOrigin: `${BETWEEN_X}px ${MID_Y}px`, transform: 'scaleX(-1)' };
    case 'h': return { transformOrigin: `0px ${MID_Y}px`, transform: 'scaleY(-1)' };
    case 'rOn': return { transformOrigin: `${ON_X}px ${MID_Y}px`, transform: 'rotate(180deg)' };
    case 'rBetween': return { transformOrigin: `${BETWEEN_X}px ${MID_Y}px`, transform: 'rotate(180deg)' };
    case 'glide': return { transformOrigin: `0px ${MID_Y}px`, transform: `translateX(${(p * CELL) / 2}px) scaleY(-1)` };
  }
}

function Cells({ f }: { f: Frieze }) {
  const cells = [];
  for (let k = -EXTRA; k < VIEW_CELLS + EXTRA; k++) {
    const m = motifAt(f, k);
    cells.push(<path key={k} className="frieze-stroke" d={LETTER_PATHS[m.letter]} transform={`translate(${k * CELL} 0)${ORIENT[m.o]}`} />);
  }
  return <>{cells}</>;
}

const Lens = ({ x }: { x: number }) => (
  <path className="symmetry-mark center" d={`M${x - 13} ${MID_Y} Q${x} ${MID_Y - 15} ${x + 13} ${MID_Y} Q${x} ${MID_Y + 15} ${x - 13} ${MID_Y} Z`} />
);

const Arrow = ({ from, to, y }: { from: number; to: number; y: number }) => (
  <g className="frieze-arrow">
    <line x1={from} y1={y} x2={to - 10} y2={y} />
    <path d={`M${to - 14} ${y - 8} L${to} ${y} L${to - 14} ${y + 8} Z`} />
  </g>
);

/** The mark for a move: mirror line, half-turn lens, glide axis with its slide, or the slide itself. */
function MoveMark({ f, id }: { f: Frieze; id: MoveId }) {
  const p = f.motifs.length;
  switch (id) {
    case 'slide': return <Arrow from={ON_X} to={ON_X + p * CELL} y={-6} />;
    case 'vOn': return <line className="symmetry-mark" x1={ON_X} y1={-12} x2={ON_X} y2={112} />;
    case 'vBetween': return <line className="symmetry-mark" x1={BETWEEN_X} y1={-12} x2={BETWEEN_X} y2={112} />;
    case 'h': return <line className="symmetry-mark" x1={0} y1={MID_Y} x2={VIEW_CELLS * CELL} y2={MID_Y} />;
    case 'rOn': return <Lens x={ON_X} />;
    case 'rBetween': return <Lens x={BETWEEN_X} />;
    case 'glide': return (
      <>
        <line className="symmetry-mark glide" x1={0} y1={MID_Y} x2={VIEW_CELLS * CELL} y2={MID_Y} />
        <Arrow from={ON_X} to={ON_X + (p * CELL) / 2} y={-6} />
      </>
    );
  }
}

/** On a narrow screen the strip shows only the five middle cells, so the letters stay a readable size. */
function useNarrow(): boolean {
  const query = '(max-width: 560px)';
  const get = () => typeof window !== 'undefined' && window.matchMedia?.(query).matches === true;
  const [narrow, setNarrow] = useState(get);
  useEffect(() => {
    const mq = window.matchMedia?.(query);
    if (!mq) return;
    const update = () => setNarrow(mq.matches);
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return narrow;
}

type Feedback = { kind: 'right' | 'wrong' | 'info'; text: string };
type Finding = 'yes' | 'no' | 'unknown';

/** Lyman's frieze demo: try the moves on a strip of letters, then name its frieze group. */
const FriezeDemo = () => {
  const [index, setIndex] = useState(0);
  const [move, setMove] = useState<{ id: MoveId; play: number } | null>(null);
  const [tried, setTried] = useState<Set<MoveId>>(new Set());
  const [solved, setSolved] = useState<Set<string>>(new Set());
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const f = FRIEZES[index];
  const narrow = useNarrow();
  const viewBox = narrow ? `${(CENTER - 2) * CELL} -20 ${5 * CELL} 140` : `0 -20 ${VIEW_CELLS * CELL} 140`;

  const choose = (i: number) => {
    setIndex(i);
    setMove(null);
    setTried(new Set());
    setFeedback(null);
  };

  const play = (id: MoveId) => {
    setMove(m => ({ id, play: (m?.play ?? 0) + 1 }));
    setTried(t => new Set(t).add(id));
    setFeedback({ kind: 'info', text: moveResult(f, id) });
  };

  const finding = (q: Question): Finding => {
    const moves = MOVES.filter(m => m.question === q);
    if (moves.some(m => tried.has(m.id) && isSymmetry(f, m.id))) return 'yes';
    return moves.every(m => tried.has(m.id)) ? 'no' : 'unknown';
  };

  const pick = (g: FriezeGroup) => {
    if (groupOf(f).id !== g.id) {
      setFeedback({ kind: 'wrong', text: groupHint(f, g) });
      return;
    }
    setSolved(s => new Set(s).add(f.id));
    setFeedback({ kind: 'right', text: `Yes: ${f.spoken} is a ${g.conway.toLowerCase()} (${g.iuc}, ${g.orbifold}).` });
  };

  const active = move ? moveInfo(move.id) : null;
  const label = `A frieze of ${f.spoken}.` + (move ? ` ${moveResult(f, move.id)}` : '');

  return (
    <div className="frieze-demo">
      <div className="frieze-picker" role="group" aria-label="Pattern">
        {FRIEZES.map((fr, i) => (
          <button key={fr.id} type="button" className="btn-theme" aria-pressed={i === index} onClick={() => choose(i)}>
            {fr.name}{solved.has(fr.id) && <><span aria-hidden="true"> ✓</span><span className="visually-hidden">{', named'}</span></>}
          </button>
        ))}
      </div>

      <svg className={`frieze-strip${move ? ' frieze-moving' : ''}`} viewBox={viewBox} role="img" aria-label={label}>
        <g className="frieze-original"><Cells f={f} /></g>
        {move && (
          <g key={`${f.id}-${move.play}`} className="frieze-copy" style={moveTransform(f, move.id)}>
            <Cells f={f} />
          </g>
        )}
        {move && <MoveMark f={f} id={move.id} />}
      </svg>
      <p className="frieze-legend">
        {active
          ? <>The pattern turns grey and the moved copy is drawn over it in teal{active.question || active.id === 'slide' ? ', and the move is marked in orange' : ''}.</>
          : 'Pick a move below to see a copy of the strip carried through it.'}
      </p>

      <div className="frieze-moves" role="group" aria-label="Moves to try">
        {MOVES.map(m => (
          <button key={m.id} type="button" className="btn-theme" onClick={() => play(m.id)}>
            {m.label}{tried.has(m.id) && <span className="frieze-tried">{isSymmetry(f, m.id) ? ' ✓' : ' ✗'}<span className="visually-hidden">{isSymmetry(f, m.id) ? ' (looks the same)' : ' (looks different)'}</span></span>}
          </button>
        ))}
      </div>

      <p className={`letter-feedback ${feedback?.kind ?? ''}`} role="status">
        {feedback?.text ?? 'Which moves leave the strip looking the same? Try them, then name its group below.'}
      </p>

      <h2 className="frieze-table-heading" id="frieze-groups-heading">Which frieze group is it?</h2>
      <div className="symmetry-table-wrap" tabIndex={0} role="region" aria-labelledby="frieze-groups-heading">
        <table className="symmetry-table frieze-table">
          <caption className="visually-hidden">Your findings so far, and the answers that pick out each of the seven frieze groups</caption>
          <thead>
            <tr>
              <th scope="col">Group</th>
              {QUESTIONS.map(q => <th key={q.q} scope="col">{q.label}</th>)}
              <th scope="col">IUC</th>
              <th scope="col">Orbifold</th>
            </tr>
          </thead>
          <tbody>
            <tr className="frieze-findings">
              <th scope="row">Your findings</th>
              {QUESTIONS.map(q => {
                const v = finding(q.q);
                return <td key={q.q}>{v === 'yes' ? 'Yes' : v === 'no' ? 'No' : 'Not tried'}</td>;
              })}
              <td colSpan={2}></td>
            </tr>
            {GROUPS.map(g => (
              <tr key={g.id}>
                <th scope="row">
                  <button type="button" className="frieze-pick" onClick={() => pick(g)}>{g.conway}</button>
                </th>
                {QUESTIONS.map(q => <td key={q.q}>{g.answers[q.q] ? 'Yes' : 'No'}</td>)}
                <td><code>{g.iuc}</code></td>
                <td>{g.orbifold}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default FriezeDemo;
