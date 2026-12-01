import '../../shared/theme.css';
import '../lesson.css';

/**
 * Cellular Automata lesson. A placeholder until the lesson content and demos are written.
 */
const CellularAutomata = () => (
  <main id="main" className="lesson-page">
    <p className="eyebrow">Computing in the Small · Lesson 1</p>
    <h1>Cellular Automata</h1>
    <p className="lesson-lead">
      Start with a row of cells, each one on or off. Give every cell the same simple rule for what it becomes next,
      based only on itself and its two neighbors. Run the rule again and again, and some of the tiniest rules grow
      patterns of astonishing complexity.
    </p>
    <aside className="wip-note" aria-label="Lesson status">
      <p>
        <strong>This lesson is coming soon.</strong> Interactive demos you can run in your browser are on the way.
      </p>
      <a href="/computing/">Back to all lessons</a>
    </aside>
  </main>
);

export default CellularAutomata;
