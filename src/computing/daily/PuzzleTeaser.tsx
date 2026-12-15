import { useState } from 'react';
import { currentStreak, dateKey, dayResult } from '../../daily/logic';
import { CKIND_INFO, daysSinceFirst, kindFor, loadComputingDaily } from './logic';

/** Panel on the Computing in the Small page inviting the student to today's puzzle, with their streak. */
export default function PuzzleTeaser() {
  const [state] = useState(() => {
    const today = dateKey();
    const record = loadComputingDaily();
    return { today, kind: kindFor(today), day: dayResult(record, today), streak: currentStreak(record, today) };
  });
  const { today, kind, day, streak } = state;

  let status: string;
  if (day.solved) status = `Solved today. ${streak > 1 ? `${streak}-day streak!` : 'Come back tomorrow to build a streak.'}`;
  else if (day.revealed) status = 'Answer seen today. A new puzzle arrives tomorrow.';
  else if (streak > 0) status = `${streak}-day streak. Solve today's puzzle to keep it going!`;
  else status = 'One puzzle a day about the machines in these lessons. Solve it to start a streak.';

  return (
    <section className={`daily-teaser${day.solved ? ' solved' : ''}`} aria-labelledby="puzzle-teaser-heading">
      <div>
        <p className="eyebrow">Puzzle of the Day #{daysSinceFirst(today) + 1}</p>
        <h2 id="puzzle-teaser-heading">Today: {CKIND_INFO[kind].title}</h2>
        <p>{status}</p>
      </div>
      <a className="store-button daily-teaser-button" href="/computing/daily/" data-umami-event="cdaily-teaser-click">
        {day.solved || day.revealed ? 'See today’s puzzle' : 'Try today’s puzzle'} <span aria-hidden="true">→</span>
      </a>
    </section>
  );
}
