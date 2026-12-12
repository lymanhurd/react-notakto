import '../shared/howtoplay.css';
import AccessibilityOptions from '../shared/AccessibilityOptions';

/** The top of the Symmetry page: a link home and the Accessibility settings (no computer pace). */
const SymmetryTop = () => (
  <div className="page-top">
    <nav aria-label="Site"><a className="back-link" href="/">← Lyman's Logic Games</a></nav>
    <AccessibilityOptions pace={false} />
  </div>
);

export default SymmetryTop;
