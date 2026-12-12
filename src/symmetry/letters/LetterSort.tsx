import { useState } from 'react';
import {
  ALPHABETS, CATEGORIES, GREEK_NAMES, LETTER_PATHS, OPS, type Category, type Op, categoryOf, listOps, moveResult, named, opInfo, spoken, wrongHint,
} from './letters';

/** The mark for a symmetry, drawn on top of the letter: a mirror line, or a lens at a half-turn centre. */
function SymmetryMark({ op }: { op: Op }) {
  if (op === 'v') return <line className="symmetry-mark" x1={50} y1={2} x2={50} y2={98} />;
  if (op === 'h') return <line className="symmetry-mark" x1={2} y1={50} x2={98} y2={50} />;
  if (op === 'r') return <path className="symmetry-mark center" d="M39 50 Q50 37 61 50 Q50 63 39 50 Z" />;
  return null;
}

/**
 * One letter drawn in its 100 × 100 box with the mark for its move. A move's box stays empty (just
 * the mark) until its button is pressed; then the letter appears as the original, pauses, and
 * swings into place. A new `play` number replays the animation.
 */
export function LetterPicture({ letter, op = 'e', play = 0, label }: { letter: string; op?: Op; play?: number; label: string }) {
  const applied = play > 0;
  const show = op === 'e' || applied;
  return (
    <svg className={`letter-picture${applied ? ' letter-moved' : ''}`} viewBox="0 0 100 100" role="img" aria-label={label}>
      {show && (
        <g key={play} className="letter-moving" style={{ transform: opInfo(op).transform }}>
          <path className="letter-stroke" d={LETTER_PATHS[letter]} />
        </g>
      )}
      <SymmetryMark op={op} />
    </svg>
  );
}

type Feedback = { kind: 'right' | 'wrong' | 'info'; text: string };

/**
 * Week 1's first demo: sort the capital letters by which of the four symmetries of the
 * Klein four-group (do nothing, vertical mirror, horizontal mirror, half turn) leave them the same.
 */
const LetterSort = () => {
  const [alphabetId, setAlphabetId] = useState(ALPHABETS[0].id);
  const alphabet = ALPHABETS.find(a => a.id === alphabetId)!;
  const { noun } = alphabet;
  const [sorted, setSorted] = useState<Record<string, string[]>>({});
  const [index, setIndex] = useState(0);
  /** How many times each move's button has been pressed for this letter (0: its box is empty). */
  const [plays, setPlays] = useState<Partial<Record<Op, number>>>({});
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const done = new Set(Object.values(sorted).flat());
  const remaining = alphabet.chars.filter(l => !done.has(l));
  const letter = remaining.length ? remaining[index % remaining.length] : null;

  const play = (o: Op) => {
    if (!letter) return;
    setPlays(p => ({ ...p, [o]: (p[o] ?? 0) + 1 }));
    setFeedback({ kind: 'info', text: moveResult(letter, o) });
  };

  const place = (cat: Category) => {
    if (!letter) return;
    if (categoryOf(letter).id !== cat.id) {
      setFeedback({ kind: 'wrong', text: wrongHint(letter, cat) });
      return;
    }
    const next = remaining.filter(l => l !== letter);
    setSorted(s => ({ ...s, [cat.id]: [...(s[cat.id] ?? []), letter] }));
    setFeedback({
      kind: 'right',
      text: next.length
        ? `Yes: ${named(letter)} keeps its look under ${listOps(cat.ops)}. ${next.length} to go.`
        : `Yes: ${named(letter)} keeps its look under ${listOps(cat.ops)}. That's every ${noun} sorted!`,
    });
    setPlays({});
    setIndex(i => (next.length ? i % next.length : 0));
  };

  const skip = () => {
    if (remaining.length < 2) return;
    setPlays({});
    setFeedback(null);
    setIndex(i => (i + 1) % remaining.length);
  };

  const changeAlphabet = (id: string) => {
    setAlphabetId(id);
    setSorted({});
    setFeedback(null);
    setPlays({});
    setIndex(0);
  };

  const reset = () => {
    setSorted({});
    setFeedback(null);
    setPlays({});
    setIndex(0);
  };

  return (
    <div className="letter-sort">
      <div className="letter-alphabet">
        <label htmlFor="letter-alphabet">Sort</label>
        <select id="letter-alphabet" value={alphabetId} onChange={e => changeAlphabet(e.target.value)}>
          {ALPHABETS.map(a => <option key={a.id} value={a.id}>{a.label}</option>)}
        </select>
      </div>
      {letter ? (
        <ul className="letter-stage" aria-label={`The ${noun} ${spoken(letter)} and its three moves`}>
          {OPS.map(o => {
            const count = plays[o.op] ?? 0;
            return (
              <li key={o.op} className="letter-frame">
                <LetterPicture letter={letter} op={o.op} play={count}
                  label={o.op === 'e' ? `The ${noun} ${spoken(letter)}`
                    : count ? moveResult(letter, o.op) : `Empty box with the ${o.label.toLowerCase()} marked. Press ${o.label} to see the ${noun} moved`} />
                {o.op === 'e' ? (
                  <p className="letter-frame-caption">Original{GREEK_NAMES[letter] && <>: <span className="letter-name">{GREEK_NAMES[letter]}</span></>}</p>
                ) : (
                  <button type="button" className="btn-theme" onClick={() => play(o.op)}>
                    <span aria-hidden="true" className="op-icon">{ICONS[o.op]}</span> {o.label}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="letter-done">All {alphabet.chars.length} {noun}s are sorted.</p>
      )}

      <p className={`letter-feedback ${feedback?.kind ?? ''}`} role="status">
        {feedback?.text ?? (letter ? `Which symmetries leave ${named(letter)} looking the same? Try them, then pick its group below.` : '')}
      </p>

      <h2 className="letter-bins-heading">{letter ? `Put ${named(letter)} in the group of symmetries it has` : 'The five groups'}</h2>
      <ul className="letter-bins">
        {CATEGORIES.map(cat => (
          <li key={cat.id}>
            <button type="button" className="letter-bin" disabled={!letter} onClick={() => place(cat)}
              aria-describedby={`bin-${cat.id}-letters`}>
              <span className="letter-bin-name">{cat.name}</span>
              <span className="letter-bin-ops">{'{'}{cat.ops.join(', ')}{'}'}</span>
            </button>
            <p className="letter-bin-letters" id={`bin-${cat.id}-letters`}>
              {(sorted[cat.id] ?? []).length ? `Sorted: ${sorted[cat.id].map(named).join(alphabetId === 'greek' ? ', ' : ' ')}` : 'None yet'}
            </p>
          </li>
        ))}
      </ul>

      <div className="letter-actions">
        <button type="button" className="btn-theme" onClick={skip} disabled={remaining.length < 2}>Skip this {noun}</button>
        <button type="button" className="btn-theme" onClick={reset} disabled={done.size === 0}>Start over</button>
        <span className="letter-count">{done.size} of {alphabet.chars.length} sorted</span>
      </div>
    </div>
  );
};

const ICONS: Record<Op, string> = { e: '•', v: '↔', h: '↕', r: '↻' };

export default LetterSort;
