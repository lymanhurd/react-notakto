import { useEffect, useState } from 'react';
import { badgeName, syncBadges } from '../shared/badges';
import type { Badge } from '../shared/badges';
import { EXPLORED_EVENT } from './explored';

/**
 * "New badge!" on a lesson page. Badges already earned when the page opens are noted silently;
 * after that, each new milestone checks for badges and announces any new ones (screen readers
 * hear it through role="status"). The note stays until it is closed.
 */
export default function LessonBadges() {
  const [fresh, setFresh] = useState<Badge[]>([]);
  useEffect(() => {
    syncBadges();
    const check = () => {
      const more = syncBadges();
      if (more.length) setFresh(f => [...f, ...more]);
    };
    window.addEventListener(EXPLORED_EVENT, check);
    return () => window.removeEventListener(EXPLORED_EVENT, check);
  }, []);
  return (
    <div role="status" className="lesson-badges">
      {fresh.length > 0 && (
        <p className="new-badges">
          <span className="badge-medal earned" aria-hidden="true">★</span>
          <span>
            {fresh.length === 1 ? 'New badge: ' : 'New badges: '}
            {fresh.map((b, i) => (
              <span key={b.id}>{i > 0 && ', '}<strong>{badgeName(b)}</strong></span>
            ))}
            . <a href="/progress/#computing-badges">See your badges</a>
          </span>
          <button type="button" className="lesson-badges-close" onClick={() => setFresh([])}
            aria-label="Close the badge note">×</button>
        </p>
      )}
    </div>
  );
}
