import { useEffect, useState, type CSSProperties } from 'react';
import Footprints from './Footprints';
import {
  ORIENT, PART_ONE, glyphPath, unitOf, type Frieze, type FriezeGroup, type FriezeLevel, type Move, type MoveKind,
  type Question, findingFor, groupHint, groupOf, isSymmetry, moveKey, moveResult, motifAt, placeClass, placesTried, stillPossible,
} from './friezes';

/** Each cell is 100 units wide; the view shows cells 0 to 8, with the centre cell in the middle. */
const CELL = 100;
const VIEW_CELLS = 9;
/** Cells drawn beyond the view on each side, so a moved copy still fills it. */
const EXTRA = 9;
const MID_Y = 50;
/** The middle cell of the view, where the slide and glide arrows start. */
const MIDDLE = 4;
const MIDDLE_X = MIDDLE * CELL + CELL / 2;
/** The x coordinate of a place on the strip (see Move in friezes.ts). */
const xOf = (at: number) => at * CELL + CELL / 2;


/** The CSS transform (and its origin, in SVG units) that carries the strip through a move. */
function moveTransform(f: Frieze, m: Move): CSSProperties {
  const p = f.motifs.length;
  switch (m.kind) {
    case 'slide': return { transform: `translateX(${p * CELL}px)` };
    case 'v': return { transformOrigin: `${xOf(m.at)}px ${MID_Y}px`, transform: 'scaleX(-1)' };
    case 'h': return { transformOrigin: `0px ${MID_Y}px`, transform: 'scaleY(-1)' };
    case 'r': return { transformOrigin: `${xOf(m.at)}px ${MID_Y}px`, transform: 'rotate(180deg)' };
    case 'glide': return {
      transformOrigin: `0px ${MID_Y}px`,
      transform: `translateX(${(p * CELL) / 2}px) scaleY(-1)`,
      ['--glide-shift' as string]: `${(p * CELL) / 2}px`,
    };
  }
}

function Cells({ f }: { f: Frieze }) {
  const cells = [];
  for (let k = -EXTRA; k < VIEW_CELLS + EXTRA; k++) {
    const m = motifAt(f, k);
    cells.push(<path key={k} className="frieze-stroke" d={glyphPath(m.letter)} transform={`translate(${k * CELL} 0)${ORIENT[m.o]}`} />);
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

/**
 * A mirror or half turn that works comes in two families. The first is the chosen one and its copies
 * one whole repeat apart (slide, then the move, then slide back). The second sits half a repeat over:
 * the move followed by a slide of one repeat is the same kind of move there. Returns the places in
 * view, each marked with its family (just the chosen place if the move fails).
 */
function families(f: Frieze, m: Move & { at: number }): { at: number; second: boolean }[] {
  if (!isSymmetry(f, m)) return [{ at: m.at, second: false }];
  const half = f.motifs.length / 2;
  const out: { at: number; second: boolean }[] = [];
  for (let i = -2 * VIEW_CELLS; i <= 2 * VIEW_CELLS; i++) {
    const at = m.at + i * half;
    if (at >= -0.5 && at <= VIEW_CELLS - 0.5) out.push({ at, second: Math.abs(i) % 2 === 1 });
  }
  return out;
}

/** The mark for a move: mirror line, half-turn lens, glide axis with its slide, or the slide itself. */
function MoveMark({ f, m }: { f: Frieze; m: Move }) {
  const p = f.motifs.length;
  switch (m.kind) {
    case 'slide': return <Arrow from={MIDDLE_X} to={MIDDLE_X + p * CELL} y={-6} />;
    case 'v': return (
      <g className={`place-${placeClass(f, m.at)}`}>
        {families(f, m).map(({ at, second }) => (
          <line key={at} className={`symmetry-mark family-${second ? 'second' : 'first'}`} x1={xOf(at)} y1={-12} x2={xOf(at)} y2={112} />
        ))}
      </g>
    );
    case 'h': return <line className="symmetry-mark" x1={0} y1={MID_Y} x2={VIEW_CELLS * CELL} y2={MID_Y} />;
    case 'r': return (
      <g className={`place-${placeClass(f, m.at)}`}>
        {families(f, m).map(({ at, second }) => <g key={at} className={`family-${second ? 'second' : 'first'}`}><Lens x={xOf(at)} /></g>)}
      </g>
    );
    case 'glide': return (
      <>
        <line className="symmetry-mark glide" x1={0} y1={MID_Y} x2={VIEW_CELLS * CELL} y2={MID_Y} />
        <Arrow from={MIDDLE_X} to={MIDDLE_X + (p * CELL) / 2} y={-6} />
      </>
    );
  }
}

/** Where a place is, counting letters from the left edge of the view, for screen readers. */
function placeName(at: number, first: number, unit: string): string {
  const n = Math.floor(at) - first + 1;
  return Number.isInteger(at) ? `through ${unit} ${n}` : `between ${unit}s ${n} and ${n + 1}`;
}

/**
 * The mirrors or centres to choose from, as buttons drawn on the strip. Places that act the same
 * (half a repeat apart) share a colour and dash pattern; a kind of place already tried shows ✓ or ✗.
 */
function Candidates({ f, kind, first, tried, onPick }: {
  f: Frieze; kind: 'v' | 'r'; first: number; tried: Set<string>; onPick: (at: number) => void;
}) {
  // One place of each kind, side by side in the middle of the strip. Places half a repeat apart act
  // the same, so drawing more would only crowd the strip with lines closer together than any real
  // mirrors or centres can be. A single repeated letter still offers both "through" and "between".
  const places = candidatePlaces(f);
  return (
    <>
      {places.map(at => {
        const x = xOf(at);
        const m: Move = { kind, at };
        const done = tried.has(moveKey(f, m));
        const works = done && isSymmetry(f, m);
        const where = placeName(at, first, unitOf(f));
        const name = (kind === 'v' ? `Mirror ${where}` : `Half-turn centre ${where.replace('through', 'on')}`)
          + (f.motifs.length > 1 ? `, kind ${placeClass(f, at) + 1} of ${f.motifs.length}` : '') + (done ? (works ? ', tried: looks the same' : ', tried: looks different') : '');
        return (
          <g key={at} className={`frieze-candidate place-${placeClass(f, at)}`} role="button" tabIndex={0} aria-label={name}
            onClick={() => onPick(at)}
            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(at); } }}>
            <title>{name}</title>
            {kind === 'v' ? (
              <>
                <rect className="frieze-hit" x={x - 18} y={-20} width={36} height={140} />
                <line className="symmetry-mark choice" x1={x} y1={-12} x2={x} y2={112} />
              </>
            ) : (
              <>
                <circle className="frieze-hit" cx={x} cy={MID_Y} r={22} />
                <Lens x={x} />
              </>
            )}
            {done && <text className="frieze-place-result" x={x} y={-6} aria-hidden="true">{works ? '✓' : '✗'}</text>}
          </g>
        );
      })}
    </>
  );
}

/** The places offered for a mirror or centre: one of each kind, starting at the middle cell. */
function candidatePlaces(f: Frieze): number[] {
  return Array.from({ length: Math.max(f.motifs.length, 2) }, (_, i) => MIDDLE + i / 2);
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

/** Lyman's frieze demo: try the moves on a strip of letters, then name its frieze group. */
const FriezeDemo = ({ level = PART_ONE }: { level?: FriezeLevel }) => {
  const { friezes: FRIEZES, moves: MOVE_KINDS, questions: QUESTIONS, groups: GROUPS } = level;
  const [index, setIndex] = useState(0);
  const [move, setMove] = useState<{ m: Move; play: number } | null>(null);
  const [choosing, setChoosing] = useState<'v' | 'r' | null>(null);
  const [tried, setTried] = useState<Set<string>>(new Set());
  const [solved, setSolved] = useState<Set<string>>(new Set());
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const f = FRIEZES[index];
  const narrow = useNarrow();
  const first = narrow ? MIDDLE - 2 : 1;
  const viewBox = narrow ? `${(MIDDLE - 2) * CELL} -20 ${5 * CELL} 140` : `0 -20 ${VIEW_CELLS * CELL} 140`;

  const choose = (i: number) => {
    setIndex(i);
    setMove(null);
    setChoosing(null);
    setTried(new Set());
    setFeedback(null);
  };

  const play = (m: Move) => {
    setChoosing(null);
    setMove(prev => ({ m, play: (prev?.play ?? 0) + 1 }));
    setTried(t => new Set(t).add(moveKey(f, m)));
    setFeedback({ kind: 'info', text: moveResult(f, m) });
  };

  const press = (kind: MoveKind) => {
    if (kind === 'v' || kind === 'r') {
      setMove(null);
      setChoosing(kind);
      setFeedback({
        kind: 'info',
        text: kind === 'v'
          ? `Where should the mirror go? Click one of the dashed lines, through a ${unitOf(f)} or between two (or Tab to one and press Enter).`
          : `Where should the centre of the half turn go? Click one of the lenses, on a ${unitOf(f)} or between two (or Tab to one and press Enter).`,
      });
      return;
    }
    play({ kind } as Move);
  };

  const findingsList = QUESTIONS.map(({ q }) => findingFor(f, q, tried));
  const narrowed = findingsList.some(v => v !== 'unknown');
  const findings = Object.fromEntries(QUESTIONS.map(({ q }) => [q, findingFor(f, q, tried)])) as Partial<Record<Question, ReturnType<typeof findingFor>>>;

  const pick = (g: FriezeGroup) => {
    if (groupOf(f).id !== g.id) {
      setFeedback({ kind: 'wrong', text: groupHint(f, g, QUESTIONS) });
      return;
    }
    setSolved(s => new Set(s).add(f.id));
    setFeedback({ kind: 'right', text: `Yes: ${f.spoken} is a ${g.conway.toLowerCase()} (${g.iuc}, ${g.orbifold}).` });
  };

  const label = `A frieze of ${f.spoken}.` + (move ? ` ${moveResult(f, move.m)}` : '');
  /** ✓ or ✗ on a button once that kind of move has been tried. */
  const mark = (kind: MoveKind) => {
    const q = MOVE_KINDS.find(k => k.kind === kind)?.question ?? null;
    const result = q ? findings[q] : tried.has('slide') ? 'yes' : 'unknown';
    if (result === 'unknown') return null;
    return <span className="frieze-tried">{result === 'yes' ? ' ✓' : ' ✗'}<span className="visually-hidden">{result === 'yes' ? ', found' : ', ruled out'}</span></span>;
  };

  return (
    <div className="frieze-demo">
      {level.rows.map(row => (
        <div key={row.label} className="frieze-picker-row">
          <p className="frieze-picker-label" aria-hidden="true">{row.label}</p>
          <div className="frieze-picker" role="group" aria-label={`Pattern: ${row.label.toLowerCase()}`}>
            {row.ids.map(id => {
              const i = FRIEZES.findIndex(fr => fr.id === id);
              const fr = FRIEZES[i];
              return (
                <button key={fr.id} type="button" className="btn-theme" aria-pressed={i === index} onClick={() => choose(i)}>
                  {fr.name}{solved.has(fr.id) && <><span aria-hidden="true"> ✓</span><span className="visually-hidden">{', named'}</span></>}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      <svg className={`frieze-strip${move ? ' frieze-moving' : ''}`} viewBox={viewBox}
        role={choosing ? 'group' : 'img'} aria-label={choosing ? `A frieze of ${f.spoken}. Choose a ${choosing === 'v' ? 'mirror' : 'centre'}.` : label}>
        <g className="frieze-original"><Cells f={f} /></g>
        {move && (
          <g key={`${f.id}-${move.play}`} className={`frieze-copy${move.m.kind === 'glide' ? ' glide' : ''}`} style={moveTransform(f, move.m)}>
            <Cells f={f} />
          </g>
        )}
        {move && <MoveMark f={f} m={move.m} />}
        {choosing && <Candidates f={f} kind={choosing} first={first} tried={tried} onPick={at => play({ kind: choosing, at })} />}
      </svg>
      <p className="frieze-legend">
        {choosing
          ? `Pick a ${choosing === 'v' ? 'mirror line' : 'centre'} on the strip. There is one of each kind of place; try them all. One that works brings a copy every half repeat.`
          : move && (move.m.kind === 'v' || move.m.kind === 'r') && isSymmetry(f, move.m)
            ? `It works, so it comes in two families. Solid: the ${move.m.kind === 'v' ? 'mirror' : 'centre'} you chose and its copies one repeat apart. Dashed and paler: a second family, half a repeat over.`
            : move
            ? 'The pattern turns grey and the moved copy is drawn over it in teal; the move is marked in orange.'
            : 'Pick a move below to see a copy of the strip carried through it.'}
      </p>

      <div className="frieze-moves" role="group" aria-label="Moves to try">
        {MOVE_KINDS.map(k => (
          <button key={k.kind} type="button" className="btn-theme" aria-pressed={k.placed ? choosing === k.kind : undefined} onClick={() => press(k.kind)}>
            {k.label}{k.placed && <span aria-hidden="true">…</span>}{mark(k.kind)}
          </button>
        ))}
      </div>

      <p className={`letter-feedback ${feedback?.kind ?? ''}`} role="status">
        {feedback?.text ?? 'Which moves leave the strip looking the same? Try them, then name its group below.'}
      </p>

      <h2 className="frieze-table-heading" id="frieze-groups-heading">Which frieze group is it?</h2>
      <div className="symmetry-table-wrap" tabIndex={0} role="region" aria-labelledby="frieze-groups-heading">
        <table className="symmetry-table frieze-table">
          <caption className="visually-hidden">{`Your findings so far, and the answers that pick out each of the ${GROUPS.length} frieze groups`}</caption>
          <thead>
            <tr>
              <th scope="col">Group <span className="frieze-footprints-note">(with Conway&rsquo;s footprints)</span></th>
              {QUESTIONS.map(q => <th key={q.q} scope="col">{q.label}</th>)}
              <th scope="col">IUC</th>
              <th scope="col">Orbifold</th>
            </tr>
          </thead>
          <tbody>
            <tr className="frieze-findings">
              <th scope="row">Your findings</th>
              {QUESTIONS.map(q => {
                const v = findings[q.q];
                const placed = q.q === 'v' || q.q === 'r';
                const { tried: n, total } = placesTried(f, q.q, tried);
                const text = v === 'yes' ? 'Yes' : v === 'no' ? 'No'
                  : placed && n > 0 ? `Not yet: ${n} of ${total} kinds of place tried` : 'Not known yet';
                return <td key={q.q} className={v === 'unknown' ? 'frieze-unknown' : undefined}>{text}</td>;
              })}
              <td colSpan={2}></td>
            </tr>
            {GROUPS.map(g => {
              const possible = stillPossible(g, findings, QUESTIONS);
              return (
              <tr key={g.id} className={possible ? (narrowed ? 'still-possible' : undefined) : 'ruled-out'}>
                <th scope="row">
                  <button type="button" className="frieze-pick" disabled={!possible} onClick={() => pick(g)}>
                    {g.conway}{!possible && <span className="visually-hidden">{', ruled out'}</span>}
                  </button>
                  <Footprints g={g} />
                </th>
                {QUESTIONS.map(q => <td key={q.q}>{g.answers[q.q] ? 'Yes' : 'No'}</td>)}
                <td><code>{g.iuc}</code></td>
                <td>{g.orbifold}</td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default FriezeDemo;
