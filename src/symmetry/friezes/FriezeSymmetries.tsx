import '../../shared/theme.css';
import '../../computing/lesson.css';
import '../letters/letters.css';
import './friezes.css';
import FriezeDemo from './FriezeDemo';

/** The frieze groups demo page. */
const FriezeSymmetries = () => (
  <main id="main" className="lesson-page symmetry-page">
    <p className="eyebrow">Symmetry</p>
    <h1>Frieze Patterns</h1>
    <p className="lesson-lead">
      A frieze is a pattern that repeats forever along a strip, like a row of letters with no end in either
      direction. Which moves carry the whole strip onto itself?
    </p>
    <p>
      Sliding along by one repeat always works. Beyond that there are four questions. Is there a horizontal
      mirror along the middle of the strip? Are there vertical mirrors? (They can go through a letter or between
      two letters, so try both.) Are there half turns? (Their centres can also be on a letter or between
      letters.) And is there a glide reflection: slide half a repeat and flip top to bottom?
    </p>
    <p>
      Four yes-or-no answers make sixteen possibilities, but only seven of them happen, because some
      symmetries bring others with them. Those seven are the seven frieze groups, with the names John Conway
      gave them.
    </p>
    <FriezeDemo />
  </main>
);

export default FriezeSymmetries;
