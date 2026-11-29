/**
 * Accommodation settings, shared by every page and saved in this browser:
 * how the computer takes its turn, larger pieces, patterns alongside colors,
 * high contrast, and less motion. Each visual setting is a class on <html>
 * (styles in theme.css); the computer's pace is read by the games when the
 * computer's turn starts.
 */

export type Speed = 'normal' | 'slow' | 'wait';

export interface A11yPrefs {
  /** normal: about a second; slow: about three; wait: until the player says go. */
  speed: Speed;
  large: boolean;
  patterns: boolean;
  contrast: boolean;
  calm: boolean;
}

export const A11Y_KEY = 'a11yPrefs';
export const A11Y_EVENT = 'a11yprefschange';

export const DEFAULT_A11Y: A11yPrefs = { speed: 'normal', large: false, patterns: false, contrast: false, calm: false };

const CLASSES: [keyof A11yPrefs, string][] = [
  ['large', 'a11y-large'],
  ['patterns', 'a11y-patterns'],
  ['contrast', 'a11y-contrast'],
  ['calm', 'a11y-calm'],
];

const SLOW_MS = 3000;

export function loadA11y(): A11yPrefs {
  try {
    const raw = localStorage.getItem(A11Y_KEY);
    if (!raw) return DEFAULT_A11Y;
    const saved = JSON.parse(raw) as Partial<A11yPrefs>;
    const speed: Speed = saved.speed === 'slow' || saved.speed === 'wait' ? saved.speed : 'normal';
    return {
      speed,
      large: saved.large === true,
      patterns: saved.patterns === true,
      contrast: saved.contrast === true,
      calm: saved.calm === true,
    };
  } catch {
    return DEFAULT_A11Y;
  }
}

/** Put the visual settings on the page (classes on <html>). */
export function applyA11y(prefs: A11yPrefs = loadA11y()): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  for (const [key, cls] of CLASSES) root.classList.toggle(cls, prefs[key] === true);
}

export function saveA11y(prefs: A11yPrefs): void {
  try {
    localStorage.setItem(A11Y_KEY, JSON.stringify(prefs));
  } catch {
    // Storage can be unavailable (private mode); the settings still apply to this page.
  }
  applyA11y(prefs);
  window.dispatchEvent(new CustomEvent(A11Y_EVENT));
}

/**
 * How long the computer waits before playing the move it has chosen, given the
 * game's usual pause; null means it waits until the player presses "Let the
 * computer move".
 */
export function computerDelay(usual: number): number | null {
  const { speed } = loadA11y();
  if (speed === 'wait') return null;
  return speed === 'slow' ? Math.max(usual, SLOW_MS) : usual;
}
