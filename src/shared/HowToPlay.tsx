import { useCallback, useEffect, useRef, useState } from 'react';
import { WALKTHROUGHS } from './walkthroughs';
import type { Walkthrough } from './walkthroughs';
import { GAME_FINISHED, track } from './analytics';
import { load, save } from './storage';
import './howtoplay.css';

/** localStorage key: the games whose first-visit invitation has been shown. */
export const SEEN_KEY = 'howToPlaySeen';

/** Each game's score key: a player with a saved score isn't new, so isn't invited. */
const STATS_KEYS: Record<string, string> = {
  'race-to-21': 'raceStats',
  nim: 'nimStats',
  'misere-nim': 'misereNimStats',
  wythoff: 'wythoffStats',
  silver: 'silverStats',
  grundy: 'grundyStats',
  kayles: 'kaylesStats',
  chomp: 'chompStats',
  notakto: 'notaktoSession',
  daily: 'dailyChallenge',
};

/** Time each step stays up while the run-through plays by itself. */
export const STEP_MS = 4000;

function hasKey(key: string): boolean {
  try {
    return localStorage.getItem(key) !== null;
  } catch {
    return false;
  }
}

/** Should this visit show the invitation? Only once per game, and never to returning players. */
function firstVisit(game: string): boolean {
  return !load<Record<string, boolean>>(SEEN_KEY, {})[game] && !hasKey(STATS_KEYS[game] ?? '');
}

/** Remember that this game's invitation has been shown (so a reload doesn't show it again). */
function markSeen(game: string): void {
  save(SEEN_KEY, { ...load<Record<string, boolean>>(SEEN_KEY, {}), [game]: true });
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const FOCUSABLE = 'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/** The step-by-step run-through, in a modal dialog. */
function WalkthroughDialog({ walkthrough, onClose }: { walkthrough: Walkthrough; onClose: (finished: boolean) => void }) {
  const { steps, title } = walkthrough;
  const [step, setStep] = useState(0);
  // With reduced motion nothing moves or advances by itself; the player steps through.
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const dialogRef = useRef<HTMLDialogElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const closed = useRef(false);
  const last = step === steps.length - 1;
  const current = steps[step];
  const autoplay = playing && !last;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (typeof dialog.showModal === 'function' && !dialog.open) dialog.showModal();
    else dialog.setAttribute('open', '');
    nextRef.current?.focus();
    return () => {
      if (dialog.open && typeof dialog.close === 'function') dialog.close();
    };
  }, []);

  useEffect(() => {
    if (!autoplay) return;
    const timer = window.setTimeout(() => setStep(s => s + 1), STEP_MS);
    return () => window.clearTimeout(timer);
  }, [autoplay, step]);

  function close() {
    if (closed.current) return;
    closed.current = true;
    onClose(last);
  }

  function go(to: number) {
    setPlaying(false);
    setStep(Math.max(0, Math.min(steps.length - 1, to)));
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLDialogElement>) {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') {
      // Keep focus inside the dialog (browsers without a native modal dialog need this).
      const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0];
      const end = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        end.focus();
      } else if (!e.shiftKey && document.activeElement === end) {
        e.preventDefault();
        first.focus();
      }
    } else if (e.key === 'ArrowRight' && !(e.target instanceof HTMLInputElement)) {
      go(step + 1);
    } else if (e.key === 'ArrowLeft') {
      go(step - 1);
    }
  }

  return (
    <dialog ref={dialogRef} className="howto-dialog" aria-labelledby="howto-title" aria-describedby="howto-caption"
      onKeyDown={onKeyDown} onCancel={e => { e.preventDefault(); close(); }}>
      <div className="howto-head">
        <h2 id="howto-title">How to play {title}</h2>
        <button type="button" className="howto-close" aria-label="Close" onClick={close}>×</button>
      </div>

      <div className="howto-stage" aria-hidden="true">
        {current.who && (
          <span className={`howto-who ${current.who}`}>{current.who === 'you' ? 'Your move' : "Computer's move"}</span>
        )}
        <div className="howto-scene" key={step}>{current.scene}</div>
      </div>

      <p id="howto-caption" className="howto-caption" aria-live="polite">{current.caption}</p>

      <div className="howto-progress" aria-hidden="true">
        {steps.map((_, i) => <span key={i} className={i === step ? 'on' : i < step ? 'done' : ''} />)}
      </div>

      <div className="howto-controls">
        <span className="howto-count">Step {step + 1} of {steps.length}</span>
        <button type="button" className="btn-theme" onClick={() => go(step - 1)} disabled={step === 0}>Back</button>
        {!last && (
          <button type="button" className="btn-theme" onClick={() => setPlaying(p => !p)}>
            {playing ? 'Pause' : 'Play'}
          </button>
        )}
        {last ? (
          <button ref={nextRef} type="button" className="btn-theme primary" onClick={close}>
            Start playing
          </button>
        ) : (
          <button ref={nextRef} type="button" className="btn-theme primary" onClick={() => go(step + 1)}>Next</button>
        )}
      </div>
    </dialog>
  );
}

/**
 * The "How to play" button for a game page, plus, on a player's first visit to that
 * game, a small invitation to watch the animated run-through. The invitation is not
 * modal and never takes focus; it is shown once per game per browser.
 */
export default function HowToPlay({ game }: { game: string }) {
  const walkthrough = WALKTHROUGHS[game];
  const [invite, setInvite] = useState(() => (walkthrough ? firstVisit(game) : false));
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (invite) markSeen(game);
  }, [invite, game]);
  // Finishing a game shows the player knows the rules: the invitation goes away.
  useEffect(() => {
    if (!invite) return;
    const hide = () => setInvite(false);
    window.addEventListener(GAME_FINISHED, hide);
    return () => window.removeEventListener(GAME_FINISHED, hide);
  }, [invite]);
  const returnTo = useRef<HTMLElement | null>(null);

  const show = useCallback((source: 'invite' | 'button') => {
    returnTo.current = source === 'button' ? buttonRef.current : null;
    setInvite(false);
    setOpen(true);
    track('howtoplay-open', { game, source });
  }, [game]);

  function close(finished: boolean) {
    setOpen(false);
    track('howtoplay-close', { game, finished });
    // Back to where the player was; the invitation is gone, so fall back to the button.
    window.setTimeout(() => (returnTo.current ?? buttonRef.current)?.focus(), 0);
  }

  function dismiss() {
    setInvite(false);
    track('howtoplay-dismiss', { game });
  }

  if (!walkthrough) return null;

  return (
    <>
      <button ref={buttonRef} type="button" className="btn-theme howto-button" onClick={() => show('button')}
        aria-haspopup="dialog">
        How to play
      </button>
      {invite && (
        <aside className="howto-invite" aria-labelledby="howto-invite-title">
          <p id="howto-invite-title">
            <strong>New to {walkthrough.title.replace(/^the /, '')}?</strong> Watch a 30-second run-through of the rules.
          </p>
          <span className="howto-invite-actions">
            <button type="button" className="btn-theme primary" onClick={() => show('invite')}>Show me how</button>
            <button type="button" className="btn-theme" onClick={dismiss}>No thanks</button>
          </span>
        </aside>
      )}
      {open && <WalkthroughDialog walkthrough={walkthrough} onClose={close} />}
    </>
  );
}
