import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { track } from './analytics';
import { announceZoom } from './displayZoom';
import './displaymode.css';

/**
 * Display mode, for projecting a game in a classroom: the board and its controls
 * get the whole window, scaled up to fill it, and everything else on the page
 * (navigation, rules, strategy notes, footer, banners) is hidden so the teacher
 * can do the explaining.
 *
 * `?display=1` in the address opens a game straight into display mode, so a
 * teacher can bookmark it. Esc or the "Exit" button leaves it; the "Full screen"
 * button also hides the browser's own toolbars.
 */

export const DISPLAY_PARAM = 'display';
const ROOT_CLASS = 'display-mode';
/** The layout width the game is drawn at before scaling (the page's normal width). */
const DESIGN_WIDTH = 960;
const MIN_SCALE = 0.5;
const MAX_SCALE = 3;
/** Room kept free for the exit bar and a little breathing space, in screen pixels. */
const MARGIN = 24;
/** Height kept clear at the top for the exit bar, in screen pixels. */
const BAR_SPACE = 48;

function paramOn(): boolean {
  try {
    const value = new URLSearchParams(window.location.search).get(DISPLAY_PARAM);
    return value !== null && value !== '0' && value !== 'false';
  } catch {
    return false;
  }
}

/** Put display mode into (or take it out of) the address, without reloading. */
function setParam(on: boolean): void {
  try {
    const url = new URL(window.location.href);
    if (on) url.searchParams.set(DISPLAY_PARAM, '1');
    else url.searchParams.delete(DISPLAY_PARAM);
    window.history.replaceState(window.history.state, '', url.toString());
  } catch {
    // The address bar is a convenience; display mode works without it.
  }
}

function fullscreenSupported(): boolean {
  return typeof document !== 'undefined' && !!document.fullscreenEnabled
    && typeof document.documentElement.requestFullscreen === 'function';
}

/**
 * Scale the page so the game fills the window: as large as fits both across and
 * down. Recomputed when the window or the game's size changes (a result banner
 * appearing, a bigger board). Small changes in the game's height only shrink the
 * scale, so the board doesn't pulse in and out as messages come and go.
 */
function useFitToWindow(active: boolean) {
  useLayoutEffect(() => {
    if (!active) return;
    const page = document.querySelector<HTMLElement>('.page');
    if (!page) return;
    let scale = 0;
    let frame = 0;
    let lastWindow = '';

    const fit = () => {
      frame = 0;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      // Narrow screens (phones) keep their own layout at normal size.
      if (vw < DESIGN_WIDTH * 0.8) {
        page.style.removeProperty('zoom');
        page.style.removeProperty('margin-top');
        scale = 1;
        announceZoom(1);
        return;
      }
      const current = scale || 1;
      const rect = page.getBoundingClientRect();
      const width = rect.width / current;
      const height = rect.height / current;
      if (width === 0 || height === 0) return;
      let next = Math.min((vw - MARGIN) / width, (vh - MARGIN - BAR_SPACE) / height);
      next = Math.max(MIN_SCALE, Math.min(MAX_SCALE, next));
      const windowKey = `${vw}x${vh}`;
      const resized = windowKey !== lastWindow;
      lastWindow = windowKey;
      // Grow only after a window resize or for a big gain; always shrink to fit.
      if (scale && !resized && next > scale && next < scale * 1.15) return;
      if (Math.abs(next - scale) < 0.005) return;
      scale = next;
      const zoom = Math.round(scale * 1000) / 1000;
      page.style.setProperty('zoom', String(zoom));
      // Clear the exit bar (the margin is scaled too, so divide it back out).
      page.style.setProperty('margin-top', `${BAR_SPACE / zoom}px`);
      announceZoom(zoom);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(fit);
    };

    fit();
    window.addEventListener('resize', schedule);
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null;
    observer?.observe(page);
    return () => {
      window.removeEventListener('resize', schedule);
      observer?.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
      page.style.removeProperty('zoom');
      page.style.removeProperty('margin-top');
      announceZoom(1);
    };
  }, [active]);
}

/**
 * The "Display mode" button for a game page's top bar, and, while display mode is
 * on, the small bar in the corner with "Full screen" and "Exit".
 */
export default function DisplayMode({ game }: { game: string }) {
  const [on, setOn] = useState(paramOn);
  const [fullscreen, setFullscreen] = useState(false);
  const enterRef = useRef<HTMLButtonElement>(null);
  const exitRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);

  // The page class goes on before paint, so a bookmarked ?display=1 never flashes the full page.
  useLayoutEffect(() => {
    document.documentElement.classList.toggle(ROOT_CLASS, on);
    return () => document.documentElement.classList.remove(ROOT_CLASS);
  }, [on]);

  useFitToWindow(on);

  const enter = useCallback(() => {
    setOn(true);
    setParam(true);
    track('display-mode', { game, on: true });
    window.setTimeout(() => exitRef.current?.focus(), 0);
  }, [game]);

  const exit = useCallback(() => {
    setOn(false);
    setParam(false);
    track('display-mode', { game, on: false });
    if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
      document.exitFullscreen().catch(() => {});
    }
    returnFocus.current = true;
  }, [game]);

  // Back on the normal page, focus returns to the button that opened display mode.
  useEffect(() => {
    if (!on && returnFocus.current) {
      returnFocus.current = false;
      enterRef.current?.focus();
    }
  }, [on]);

  useEffect(() => {
    const onChange = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  // Esc leaves display mode, unless something else used it first: closing a
  // dialog, or dropping a selected stone or coin (those games mark it handled).
  useEffect(() => {
    if (!on) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      if (document.querySelector('dialog[open]')) return;
      // Let the game's own Esc handlers run first, then see whether they used it.
      window.setTimeout(() => {
        if (!e.defaultPrevented) exit();
      }, 0);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [on, exit]);

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  }

  return (
    <>
      <button ref={enterRef} type="button" className="btn-theme display-mode-button" onClick={enter}
        title="Show only the game, large, for projecting in a classroom">
        Display mode
      </button>
      {on && createPortal(
        <div className="display-bar" role="region" aria-label="Display mode">
          {fullscreenSupported() && (
            <button type="button" className="btn-theme" onClick={toggleFullscreen} aria-pressed={fullscreen}>
              {fullscreen ? 'Leave full screen' : 'Full screen'}
            </button>
          )}
          <button ref={exitRef} type="button" className="btn-theme" onClick={exit} aria-keyshortcuts="Escape">
            Exit display mode <kbd>Esc</kbd>
          </button>
        </div>,
        document.body,
      )}
    </>
  );
}
