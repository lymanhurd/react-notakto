import '../shared/theme.css';
import '../computing/lesson.css';
import './symmetry.css';
import { FRIEZES, WEEKS } from './weeks';
import LetterSort from './LetterSort';

/**
 * The Symmetry course page, in progress. It is not linked from any menu or landing page and
 * asks search engines not to index it (see `noindex` in src/shared/seo.ts) until it is ready.
 */
const Symmetry = () => (
  <main id="main" className="lesson-page symmetry-page">
    <p className="eyebrow">A new course</p>
    <h1>Symmetry</h1>
    <p className="lesson-lead">
      What can you do to a pattern that leaves it looking exactly the same? Turn it, flip it, slide it, or
      some mix of the three. This course follows that one question from the letters of the alphabet to
      wallpaper, and on to tilings that never repeat at all.
    </p>
    <p>
      It grew out of a six-week class that Lyman and Glenn Hurd taught for MIT's Educational Studies
      Program (Cascade, 2026).
    </p>

    <aside className="wip-note" aria-label="Course news">
      <p><strong>Work in progress.</strong> Interactive lessons will appear here week by week.</p>
    </aside>

    <section aria-labelledby="letters-heading" className="symmetry-demo">
      <p className="eyebrow">Week 1 demo</p>
      <h2 id="letters-heading">Sorting the alphabet by its symmetries</h2>
      <p>
        There are four things you can do to a capital letter that might leave it looking the same:
        do nothing (<strong>e</strong>), flip it in a vertical mirror (<strong>v</strong>, left to right), flip it in a
        horizontal mirror (<strong>h</strong>, top to bottom), or give it a half turn (<strong>r</strong>, 180°). Together these
        four make a group called the Klein four-group, or D₂. The symmetries a letter does have always form
        one of its five subgroups, so every letter lands in one of five groups.
      </p>
      <p>
        Try each move on the letter, then put the letter in its group. The letters here are drawn plainly on
        purpose: in many fonts small details, such as a B whose top is smaller than its bottom, spoil a symmetry.
      </p>
      <LetterSort />
    </section>

    <section aria-labelledby="weeks-heading">
      <h2 id="weeks-heading">The six weeks</h2>
      <ol className="symmetry-weeks">
        {WEEKS.map((week, i) => (
          <li key={week.title} className="symmetry-week">
            <h3><span className="symmetry-week-number">Week {i + 1}<span className="visually-hidden">:</span></span> {week.title}</h3>
            <p>{week.summary}</p>
            <ul>
              {week.topics.map(topic => <li key={topic}>{topic}</li>)}
            </ul>
          </li>
        ))}
      </ol>
    </section>

    <section aria-labelledby="friezes-heading">
      <h2 id="friezes-heading">A preview: the seven frieze patterns</h2>
      <p>
        A frieze is a pattern that repeats forever along a strip. However it is drawn, it has one of just
        seven sets of symmetries. John Conway named each one after the footprints it would leave, and
        each also has a crystallographers' (IUC) symbol and an orbifold signature.
      </p>
      <div className="symmetry-table-wrap" tabIndex={0} role="region" aria-labelledby="friezes-caption">
        <table className="symmetry-table">
          <caption id="friezes-caption">The seven frieze groups</caption>
          <thead>
            <tr>
              <th scope="col">Conway's name</th>
              <th scope="col">Example</th>
              <th scope="col">IUC symbol</th>
              <th scope="col">Orbifold signature</th>
              <th scope="col">Symmetries besides sliding along the strip</th>
            </tr>
          </thead>
          <tbody>
            {FRIEZES.map(f => (
              <tr key={f.iuc}>
                <th scope="row">{f.conway}</th>
                <td><span className="symmetry-letters" aria-hidden="true">{f.letters} …</span><span className="visually-hidden">{f.spoken}</span></td>
                <td><code>{f.iuc}</code></td>
                <td>{f.orbifold}</td>
                <td>{f.symmetries}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  </main>
);

export default Symmetry;
