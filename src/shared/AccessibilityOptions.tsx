import { useEffect, useId, useState } from 'react';
import { A11Y_EVENT, loadA11y, saveA11y } from './a11yPrefs';
import type { A11yPrefs, Speed } from './a11yPrefs';
import { currentSection, withFrom } from './section';
import './a11y.css';

const SPEEDS: { value: Speed; label: string; note: string }[] = [
  { value: 'normal', label: 'Normal', note: 'about a second' },
  { value: 'slow', label: 'Slow', note: 'about three seconds' },
  { value: 'wait', label: 'Wait for me', note: 'press "Let the computer move" or C' },
];

const TOGGLES: { key: 'large' | 'patterns' | 'contrast' | 'calm'; label: string; note: string }[] = [
  { key: 'large', label: 'Larger pieces', note: 'bigger stones, squares, coins and symbols' },
  { key: 'patterns', label: 'Numbers and patterns with colors', note: 'cluster sizes on stones, letters on coins, dashed hint outlines, marks on odd numbers' },
  { key: 'contrast', label: 'High contrast', note: 'stronger text, lines and borders' },
  { key: 'calm', label: 'Reduce motion', note: 'no glowing or sliding animations' },
];

/**
 * The settings themselves: used in the page-top panel and on the Accessibility page.
 * Pages with no computer opponent (the Computing lessons) pass pace={false} to leave out its pace.
 */
export function AccessibilitySettings({ pace = true }: { pace?: boolean }) {
  const [prefs, setPrefs] = useState<A11yPrefs>(loadA11y);
  const id = useId();

  // Another copy of the settings (or another tab) changed them.
  useEffect(() => {
    const sync = () => setPrefs(loadA11y());
    window.addEventListener(A11Y_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(A11Y_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  function update(next: A11yPrefs) {
    setPrefs(next);
    saveA11y(next);
  }

  return (
    <div className="a11y-settings">
      {pace && <fieldset>
        <legend>Computer's turn</legend>
        {SPEEDS.map(s => (
          <label key={s.value} className="a11y-option">
            <input type="radio" name={`${id}-speed`} value={s.value} checked={prefs.speed === s.value}
              onChange={() => update({ ...prefs, speed: s.value })} />
            <span><strong>{s.label}</strong> <span className="a11y-note">{s.note}</span></span>
          </label>
        ))}
      </fieldset>}
      <fieldset>
        <legend>Display</legend>
        {TOGGLES.map(t => (
          <label key={t.key} className="a11y-option">
            <input type="checkbox" checked={prefs[t.key]}
              onChange={e => update({ ...prefs, [t.key]: e.target.checked })} />
            <span><strong>{t.label}</strong> <span className="a11y-note">{t.note}</span></span>
          </label>
        ))}
      </fieldset>
      <p className="a11y-saved">Saved in this browser for every game and lesson.</p>
    </div>
  );
}

/** "Accessibility" button at the top of game and lesson pages, opening the settings. */
export default function AccessibilityOptions({ pace = true }: { pace?: boolean }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <button type="button" className="btn-theme a11y-button" aria-expanded={open} aria-controls={panelId}
        onClick={() => setOpen(o => !o)}>
        Accessibility
      </button>
      <section id={panelId} className="a11y-panel" aria-label="Accessibility settings" hidden={!open}>
        {open && (
          <>
            <AccessibilitySettings pace={pace} />
            <p className="a11y-more">
              <a href={withFrom('/accessibility/', currentSection())}>Keyboard controls and more about accessibility</a>
            </p>
          </>
        )}
      </section>
    </>
  );
}
