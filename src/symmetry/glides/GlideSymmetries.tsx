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
      The first two rows of patterns below all have glide reflections, and some have more besides. The
      square spirals in four positions repeat every four shapes, so their glide slides along by two. The
      last row is the one-letter strips from part 1 again, to check that a glide never adds anything new
      to them.
    </p>
    <p>
      Conway&rsquo;s footprints show where the glide comes from. Walking leaves a <em>step</em>: left and
      right prints taking turns, each one the mirror image of the last, half a stride along. That is a glide
      reflection, and nothing else. The <em>spinning sidle</em> has glides too, hidden among its mirrors and
      half turns.
    </p>
    <FriezeDemo level={PART_TWO} />
    <aside className="frieze-activity" aria-labelledby="feet-activity-heading">
      <h2 id="feet-activity-heading">Try it with your feet</h2>
      <p>
        With a strip of tape on the floor as the middle line, act out the two new groups:
      </p>
      <ul>
        <li><strong>Step:</strong> just walk along the tape, left foot on one side and right foot on the other.</li>
        <li><strong>Spinning sidle:</strong> face across the tape and take a sideways step, then turn half a turn and take another, and keep going.</li>
      </ul>
      <p>
        In the step, no single move carries one footprint onto the next: it takes a flip and a slide together.
        That is the glide reflection. Then try all seven ways in a row, and have classmates name each trail.
      </p>
    </aside>
  </main>
);

export default GlideSymmetries;
