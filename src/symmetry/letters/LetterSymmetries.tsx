import '../../shared/theme.css';
import '../../computing/lesson.css';
import './letters.css';
import LetterSort from './LetterSort';

/** The letter symmetries demo page. */
const LetterSymmetries = () => (
  <main id="main" className="lesson-page symmetry-page">
    <p className="eyebrow">Symmetry</p>
    <h1>Letter Symmetries</h1>
    <p className="lesson-lead">
      There are four things you can do to a capital letter that might leave it looking the same: do
      nothing (<strong>e</strong>), flip it in a vertical mirror (<strong>v</strong>, left to right), flip it in a
      horizontal mirror (<strong>h</strong>, top to bottom), or give it a half turn (<strong>r</strong>, 180°).
    </p>
    <p>
      Together these four make a group called the Klein four-group, or D₂. The symmetries a letter does
      have always form one of its five subgroups, so every letter lands in one of five groups.
    </p>
    <p>
      Try each move on the letter, then put the letter in its group. The Sort menu also offers the whole Greek alphabet, each letter with its name, and a set of symbols. The letters here are drawn plainly on
      purpose: in many fonts small details, such as a B whose top is smaller than its bottom, spoil a symmetry. With a screen reader, each box describes the moved letter, including whether it
      looks the same as the original.
    </p>
    <LetterSort />
  </main>
);

export default LetterSymmetries;
