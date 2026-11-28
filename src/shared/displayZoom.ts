import { useEffect, useState } from 'react';

/** Display mode's page scale, shared with drawings that must re-render to stay sharp. */

const ZOOM_EVENT = 'displayzoom';

/** The scale display mode currently draws the page at (1 when it is off). */
let currentZoom = 1;

export function announceZoom(zoom: number): void {
  if (zoom === currentZoom) return;
  currentZoom = zoom;
  window.dispatchEvent(new Event(ZOOM_EVENT));
}

/**
 * The display-mode scale, for drawings (the NoTakTo canvas) that need more pixels
 * to stay sharp when the page is enlarged.
 */
export function useDisplayZoom(): number {
  const [zoom, setZoom] = useState(currentZoom);
  useEffect(() => {
    const onZoom = () => setZoom(currentZoom);
    window.addEventListener(ZOOM_EVENT, onZoom);
    // The scale may have changed between this component's render and now.
    onZoom();
    return () => window.removeEventListener(ZOOM_EVENT, onZoom);
  }, []);
  return zoom;
}
