import { useLayoutEffect, useRef } from 'react';

/**
 * For pages with several boards (Game Sums): when the board in focus runs out
 * of pieces, focus would fall to the page. This moves it to the next board's
 * piece instead. Put the returned ref on the element that holds all the boards.
 */
export function useFocusRescue<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null);
  const inside = useRef(false);
  const attached = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const area = ref.current;
    if (area && attached.current !== area) {
      attached.current = area;
      area.addEventListener('focusin', () => { inside.current = true; });
      area.addEventListener('focusout', e => {
        const next = e.relatedTarget as Node | null;
        if (next && !area.contains(next)) inside.current = false;
      });
    }
    if (!area || !inside.current) return;
    const focus = document.activeElement;
    if (focus && focus !== document.body && document.contains(focus)) return;
    const pieces = [...area.querySelectorAll<HTMLElement>('[data-row][data-col]')];
    const target = pieces.find(p => p.tabIndex === 0 && p.getAttribute('aria-disabled') !== 'true')
      ?? pieces.find(p => p.tabIndex === 0) ?? pieces[0];
    target?.focus();
  });

  return ref;
}
