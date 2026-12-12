import { useState } from 'react';
import {
  CATEGORIES, LETTERS, LETTER_PATHS, OPS, type Category, type Op, categoryOf, listOps, opInfo, wrongHint,
} from './letters';

/** One letter drawn in its 100 × 100 box, optionally moved by one of the four symmetries. */
export function LetterPicture({ letter, op = 'e', label, className = '' }: { letter: string; op?: Op; label?: string; className?: string }) {
  return (
    <svg className={`letter-picture ${className}`} viewBox="0 0 100 100"
      role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <g className="letter-moving" style={{ transform: opInfo(op).transform }}>
        <path d={LETTER_PATHS[letter]} />
      </g>
    </svg>
  );
}

type Feedback = { kind: 'right' | 'wrong' | 'info'; text: string };

/**
 * Week 1's first demo: sort the capital letters by which of the four symmetries of the
 * Klein four-group (do nothing, vertical mirror, horizontal mirror, half turn) leave them the same.
 */
const LetterSort = () => {
  const [sorted, setSorted] = useState<Record<string, string[]>>({});
  const [index, setIndex] = useState(0);
  const [op, setOp] = useState<Op>('e');
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const done = new Set(Object.values(sorted).flat());
  const remaining = LETTERS.filter(l => !done.has(l));
  const letter = remaining.length ? remaining[index % remaining.length] : null;

  const tryOp = (o: Op) => {
    if (!letter) return;
    setOp(o);
    setFeedback({ kind: 'info', text: o === 'e' ? `${letter} as it started.` : `${letter} ${opInfo(o).describe}. Compare it with the original.` });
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
        ? `Yes: ${letter} keeps its look under ${listOps(cat.ops)}. ${next.length} to go.`
        : `Yes: ${letter} keeps its look under ${listOps(cat.ops)}. That's every letter sorted!`,
    });
    setOp('e');
    setIndex(i => (next.length ? i % next.length : 0));
  };

  const skip = () => {
    if (remaining.length < 2) return;
    setOp('e');
    setFeedback(null);
    setIndex(i => (i + 1) % remaining.length);
  };

  const reset = () => {
    setSorted({});
    setFeedback(null);
    setOp('e');
    setIndex(0);
  };

  return (
    <div className="letter-sort">
      <div className="letter-stage">
        {letter ? (
          <>
            <figure className="letter-frame">
              <LetterPicture letter={letter} label={`The letter ${letter}`} />
              <figcaption>Original</figcaption>
            </figure>
            <figure className="letter-frame">
              <LetterPicture letter={letter} op={op} className="letter-moved"
                label={`The letter ${letter}, ${opInfo(op).describe}`} />
              <figcaption>{opInfo(op).label}</figcaption>
            </figure>
          </>
        ) : (
          <p className="letter-done">All 26 letters are sorted.</p>
        )}
      </div>

      {letter && (
        <div className="letter-ops" role="group" aria-label={`Try a symmetry on ${letter}`}>
          {OPS.map(o => (
            <button key={o.op} type="button" className="btn-theme" aria-pressed={op === o.op} onClick={() => tryOp(o.op)}>
              <span aria-hidden="true" className="op-icon">{ICONS[o.op]}</span> {o.label}
            </button>
          ))}
        </div>
      )}

      <p className={`letter-feedback ${feedback?.kind ?? ''}`} role="status">
        {feedback?.text ?? (letter ? `Which symmetries leave ${letter} looking the same? Try them, then pick its group below.` : '')}
      </p>

      <h3 className="letter-bins-heading">{letter ? `Put ${letter} in the group of symmetries it has` : 'The five groups'}</h3>
      <ul className="letter-bins">
        {CATEGORIES.map(cat => (
          <li key={cat.id}>
            <button type="button" className="letter-bin" disabled={!letter} onClick={() => place(cat)}
              aria-describedby={`bin-${cat.id}-letters`}>
              <span className="letter-bin-name">{cat.name}</span>
              <span className="letter-bin-ops">{'{'}{cat.ops.join(', ')}{'}'}</span>
            </button>
            <p className="letter-bin-letters" id={`bin-${cat.id}-letters`}>
              {(sorted[cat.id] ?? []).length ? `Sorted: ${sorted[cat.id].join(' ')}` : 'None yet'}
            </p>
          </li>
        ))}
      </ul>

      <div className="letter-actions">
        <button type="button" className="btn-theme" onClick={skip} disabled={remaining.length < 2}>Skip this letter</button>
        <button type="button" className="btn-theme" onClick={reset} disabled={done.size === 0}>Start over</button>
        <span className="letter-count">{done.size} of 26 sorted</span>
      </div>
    </div>
  );
};

const ICONS: Record<Op, string> = { e: '•', v: '↔', h: '↕', r: '↻' };

export default LetterSort;
