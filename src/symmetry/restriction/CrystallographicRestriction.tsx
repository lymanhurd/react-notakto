import '../../shared/theme.css';
import '../../computing/lesson.css';
import '../letters/letters.css';
import '../friezes/friezes.css';
import './restriction.css';
import RestrictionDemo from './RestrictionDemo';
import { FOLDS, allowed, fmt, fmtAngle, gap } from './restriction';

/** The crystallographic restriction page: why a lattice only allows 2-, 3-, 4- and 6-fold turns. */
const CrystallographicRestriction = () => (
  <main id="main" className="lesson-page symmetry-page">
    <p className="eyebrow">Symmetry</p>
    <h1>The Crystallographic Restriction</h1>
    <p className="lesson-lead">
      A wallpaper pattern can have half turns, third turns, quarter turns and sixth turns. It can never have a
      fifth turn, or a seventh, or an eighth. Why not?
    </p>
    <p>
      A wallpaper pattern repeats in two different directions, so its translations form a <em>lattice</em>: start
      at one point and take every place you can reach by sliding. Among all those slides, pick a shortest one,
      and call its length one step. Turn the picture so that this step points to the right. Then the lattice has
      points P₀, P₁, P₂ and P₃ in a row, one step apart.
    </p>
    <p>
      Suppose turning by some angle about a lattice point carries the whole lattice onto itself. Then it works
      about every lattice point, because a slide carries one point to another, and turning back the other way
      works too. So turn P₀ about P₁, and turn P₃ about P₂ by the same angle the other way. Both land on lattice
      points, P₀′ and P₃′, at the same height, so the slide from P₀′ to P₃′ is horizontal.
    </p>
    <RestrictionDemo />
    <p>
      That horizontal slide must be a whole number of steps. If it were, say, 1.6 steps, then sliding back one
      step would leave a slide of 0.6 steps, shorter than the shortest one. Its length is 1 + 2 cos θ, which can
      only be between −1 and 3, so 2 cos θ must be −2, −1, 0, 1 or 2. Those give turns of 180°, 120°, 90°, 60°
      and 0°: 2-, 3-, 4- and 6-fold turns, and no turn at all.
    </p>

    <h2 className="frieze-table-heading" id="restriction-table-heading">Every turn, checked</h2>
    <div className="symmetry-table-wrap" tabIndex={0} role="region" aria-labelledby="restriction-table-heading">
      <table className="symmetry-table restriction-table">
        <thead>
          <tr>
            <th scope="col">Turn</th>
            <th scope="col">Angle θ</th>
            <th scope="col">P₀′P₃′ = 1 + 2 cos θ</th>
            <th scope="col">Whole number?</th>
          </tr>
        </thead>
        <tbody>
          {FOLDS.map(n => {
            const a = 360 / n;
            const ok = allowed(a);
            return (
              <tr key={n} className={ok ? 'restriction-ok' : undefined}>
                <th scope="row">{n}-fold</th>
                <td>{fmtAngle(Number(a.toFixed(2)))}</td>
                <td>{fmt(gap(a))}</td>
                <td>{ok ? 'Yes: allowed' : 'No: impossible'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
    <p>
      The restriction needs the lattice. Patterns that never repeat, such as Penrose tilings, can have
      five-fold turns, because they have no shortest slide to measure with.
    </p>
  </main>
);

export default CrystallographicRestriction;
