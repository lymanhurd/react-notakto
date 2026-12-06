import '../shared/howtoplay.css';
import AccessibilityOptions from '../shared/AccessibilityOptions';

/**
 * The top of every Computing lesson, like a game page's: the link back to the lessons and the
 * Accessibility settings (without the computer's pace, since there is no opponent).
 */
const LessonTop = () => (
  <div className="page-top">
    <nav aria-label="Computing in the Small"><a className="back-link" href="/computing/">← Computing in the Small</a></nav>
    <AccessibilityOptions pace={false} />
  </div>
);

export default LessonTop;
