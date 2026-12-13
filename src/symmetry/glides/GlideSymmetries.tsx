import '../../shared/theme.css';
import '../../computing/lesson.css';
import '../letters/letters.css';
import '../friezes/friezes.css';
import FriezeDemo from '../friezes/FriezeDemo';
import { PART_TWO } from '../friezes/friezes';

/** The second frieze page: glide reflections and all seven frieze groups. */
const GlideSymmetries = () => (
  <main id="main" className="lesson-page symmetry-page">
    <p className="eyebrow">Symmetry</p>
    <h1>Frieze Patterns II: Glide Reflections</h1>
    <p className="lesson-lead">
      Some strips line up with themselves only after two moves in a row. A glide reflection is one of those
      double moves.
    </p>
    <p>
      A glide reflection first reflects the strip in its horizontal middle line, flipping it top to bottom,
      and then slides it along by half a repeat. Neither half has to work by itself. In a row of F and
      upside-down F, flipping turns every F upside down, so the strip looks wrong; sliding half a repeat
      then puts each flipped letter on top of its partner, and the strip looks the same again.
    </p>
    <p>
      For a glide to count as something new, the reflection in the horizontal line must <em>not</em> be a
      symmetry on its own. If the flip already works, as it does for a row of B&rsquo;s, the strip has a
      horizontal mirror, and a glide is nothing more than that mirror followed by a slide. That is why the
      glide here always slides half a repeat: a whole repeat would just be the mirror and an ordinary slide.
    </p>
    <p>
      With four yes-or-no questions there are sixteen possible answers, but only seven of them happen,
      because some symmetries bring others with them. Those are the seven frieze groups.
    </p>
    <p>
      The first row of patterns below all have glide reflections, and some have more besides. Some
      repeat every four letters, and then the glide slides along by two. The second row is the one-letter
      strips from part 1 again, to check that a glide never adds anything new to them.
    </p>
    <FriezeDemo level={PART_TWO} />
  </main>
);

export default GlideSymmetries;
