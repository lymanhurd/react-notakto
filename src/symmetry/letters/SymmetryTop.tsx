import '../../shared/howtoplay.css';
import AccessibilityOptions from '../../shared/AccessibilityOptions';

/** The top of a Symmetry demo: the link back to the demos and the Accessibility settings (no computer pace). */
const SymmetryTop = () => (
  <div className="page-top">
    <nav aria-label="Symmetry"><a className="back-link" href="/symmetry/">← Symmetry</a></nav>
    <AccessibilityOptions pace={false} />
  </div>
);

export default SymmetryTop;
