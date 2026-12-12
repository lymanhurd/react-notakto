import '../../shared/theme.css';
import '../../computing/lesson.css';
import '../letters/letters.css';
import './friezes.css';
import FriezeDemo from './FriezeDemo';

/** The first frieze page: strips of one repeated letter, without glide reflections. */
const FriezeSymmetries = () => (
  <main id="main" className="lesson-page symmetry-page">
    <p className="eyebrow">Symmetry</p>
    <h1>Frieze Patterns</h1>
    <p className="lesson-lead">
      A frieze is a pattern that repeats forever along a strip, like a row of letters with no end in either
      direction. Which moves carry the whole strip onto itself?
    </p>
    <p>
      Sliding along by one repeat always works. Beyond that there are three questions. Is there a horizontal
      mirror along the middle of the strip? Are there vertical mirrors? (They can go through a letter or between
      two letters, so try both.) Are there half turns? (Their centres can also be on a letter or between
      letters.)
    </p>
    <p>
      Every strip here is one letter repeated, and it turns out to have precisely the symmetries of that one
      letter, together with the slides. A row of A&rsquo;s has vertical mirrors because A has one; a row of
      N&rsquo;s has half turns because N does. So the five ways to sort letters give five frieze groups, with
      the names John Conway gave them.
    </p>
    <FriezeDemo />
    <p>
      There are seven frieze groups in all. The last two need a new kind of move, the glide reflection, which
      comes in <a href="/symmetry/glides/">Frieze Patterns II: Glide Reflections</a>.
    </p>
  </main>
);

export default FriezeSymmetries;
