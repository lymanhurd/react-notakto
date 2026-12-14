import '../../shared/theme.css';
import '../../computing/lesson.css';
import '../letters/letters.css';
import './friezes.css';
import FriezeDemo from './FriezeDemo';

/** The first frieze page: strips of one repeated letter, then two letters taking turns, without glide reflections. */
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
      Start with the strips in the first row, each one letter repeated. Such a strip turns out to have
      precisely the symmetries of that one letter, together with the slides. A row of A&rsquo;s has vertical
      mirrors because A has one; a row of N&rsquo;s has half turns because N does. So the five ways to sort
      letters give five frieze groups, with the names John Conway gave them.
    </p>
    <p>
      Conway chose names you can act out. Each group is the trail of footprints left by one way of moving
      along the strip: a <em>hop</em> on one foot, a <em>sidle</em> sideways with the feet side by side, a{' '}
      <em>jump</em> with both feet together, and the <em>spinning</em> versions, which turn half a turn
      between prints. The table below shows his footprint picture for each group. Its prints have exactly
      the symmetries of the letter strips in the same group, so a picture is a handy way to remember which
      group is which.
    </p>
    <p>
      The second row has more problems: two letters taking turns. Now a move has to work for both letters at
      once, so it is worth trying every kind of place. N has a half turn, but in N F N F the F spoils it. Two
      plain F&rsquo;s, one of them flipped, can make a pattern with mirrors that neither letter has by
      itself. Each of these strips still lands in one of the same five groups.
    </p>
    <FriezeDemo />
    <aside className="frieze-activity" aria-labelledby="feet-activity-heading">
      <h2 id="feet-activity-heading">Try it with your feet</h2>
      <p>
        Conway&rsquo;s names are meant to be acted out. Put a strip of tape on the floor for the middle line of
        the frieze, and take turns moving along it in each of these ways:
      </p>
      <ul>
        <li><strong>Hop:</strong> hop along on one foot.</li>
        <li><strong>Sidle:</strong> face across the tape and shuffle sideways, feet side by side.</li>
        <li><strong>Jump:</strong> jump along with both feet together, one on each side of the tape.</li>
        <li><strong>Spinning hop:</strong> hop on one foot, turning half a turn with every hop.</li>
        <li><strong>Spinning jump:</strong> jump with both feet together, turning half a turn with every jump.</li>
      </ul>
      <p>
        Then check the trail. Where would a mirror go? Where could you stand and spin half a turn without the
        prints changing? For a lasting trail, step on paper with chalky shoes or trace around your feet. As a
        game, one student makes a trail in secret and the others name its group.
      </p>
    </aside>
    <p>
      There are seven frieze groups in all. The last two need a new kind of move, the glide reflection, which
      comes in <a href="/symmetry/glides/">Frieze Patterns II: Glide Reflections</a>.
    </p>
  </main>
);

export default FriezeSymmetries;
