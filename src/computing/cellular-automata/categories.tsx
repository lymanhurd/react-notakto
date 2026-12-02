import type { ReactNode } from 'react';
import {
  isAffine, isBijective, isLinear, isNeighborsOnly, isSurjective, linearFormula, wolframClass,
} from './logic';

/**
 * The name used on the page for rules that ignore the middle cell. Kept in one place so it
 * is easy to change if a better word turns up.
 */
export const NEIGHBORS_ONLY = 'Neighbors-only';

export type CategoryId = 'bijective' | 'surjective' | 'linear' | 'class1' | 'class2' | 'class3' | 'class4' | 'neighbors';

export interface Category {
  id: CategoryId;
  label: string;
  /** Does the rule belong to this category? */
  applies: (rule: number) => boolean;
  /** One sentence about this rule and this category. */
  verdict: (rule: number) => string;
  /** The longer explanation shown in the popup. */
  body: ReactNode;
  /** Rules to try, as buttons in the popup. */
  examples: number[];
}

const CLASS_NOTE = (
  <p className="ca-note">
    The classes describe what a rule does from a random start, and sorting rules into them is a judgment call.
    This page follows Genaro Martínez's 2013 table of the 88 essentially different rules. A few rules, such as 41,
    54 and 106, are placed in a different class by other authors.
  </p>
);

const classVerdict = (c: number) => (rule: number) =>
  wolframClass(rule) === c
    ? `Rule ${rule} is in class ${'I II III IV'.split(' ')[c - 1]}.`
    : `Rule ${rule} is in class ${'I II III IV'.split(' ')[wolframClass(rule) - 1]}, not this one.`;

export const CATEGORIES: Category[] = [
  {
    id: 'bijective',
    label: 'Bijective',
    applies: isBijective,
    verdict: r => isBijective(r)
      ? `Rule ${r} is bijective: you could run its picture backwards.`
      : `Rule ${r} is not bijective: some different rows turn into the same next row, so information is lost.`,
    body: (
      <>
        <p>
          A bijective (or reversible) rule never loses information. On an endless row of cells, every row has exactly
          one row that comes before it, so the whole history could be run backwards like a film in reverse.
        </p>
        <p>
          Only six of the 256 elementary rules are bijective: 15, 51, 85, 170, 204 and 240. Each one shifts the row one
          step left or right, or leaves it alone, and some also swap on and off. Every bijective rule is also surjective.
        </p>
        <p className="ca-note">
          The label is about the endless row. On a ring of one particular size a few more rules can happen to be
          reversible: rule 150, for example, is reversible on any ring whose size is not a multiple of 3.
        </p>
      </>
    ),
    examples: [15, 51, 170, 204],
  },
  {
    id: 'surjective',
    label: 'Surjective',
    applies: isSurjective,
    verdict: r => isSurjective(r)
      ? `Rule ${r} is surjective: every row can be produced from some row.`
      : `Rule ${r} is not surjective: it has Garden of Eden rows that can only ever be a starting row.`,
    body: (
      <>
        <p>
          A surjective rule can produce every possible row: whatever row you write down, some row turns into it. A rule
          that is not surjective has <strong>Garden of Eden</strong> rows, which can be a starting row but can never
          appear later.
        </p>
        <p>
          Thirty of the 256 elementary rules are surjective, including rules 30, 45, 90, 105 and 150. Moore and Myhill's
          Garden of Eden theorem says a rule is surjective exactly when two rows that differ in only finitely many cells
          never give the same next row.
        </p>
      </>
    ),
    examples: [30, 45, 90, 150, 106],
  },
  {
    id: 'linear',
    label: 'Linear',
    applies: isAffine,
    verdict: r => isLinear(r)
      ? `Rule ${r} is linear: new cell = ${linearFormula(r)}.`
      : isAffine(r)
        ? `Rule ${r} is affine, linear with its output flipped: new cell = ${linearFormula(r)}.`
        : `Rule ${r} is not linear.`,
    body: (
      <>
        <p>
          A linear rule finds each new cell by adding up some of left, self and right and keeping only whether the total
          is odd or even. That is the exclusive or (XOR). The linear rules are 0, 60, 90, 102, 150, 170, 204 and 240.
          Their flipped versions (255, 195, 165, 153, 105, 85, 51 and 15) are called affine and are lit here too.
        </p>
        <p>
          Linear rules obey superposition: XOR two starting rows together, and the picture is the XOR of the two
          pictures. That is why rule 90, left XOR right, turns a single cell into Pascal's triangle with the even
          numbers left out, the Sierpinski triangle.
        </p>
      </>
    ),
    examples: [90, 150, 60, 105],
  },
  {
    id: 'class1',
    label: 'Class I',
    applies: r => wolframClass(r) === 1,
    verdict: classVerdict(1),
    body: (
      <>
        <p>
          From almost any random start, a class I rule quickly makes every cell the same, all off or all on, and then
          nothing ever changes. It is like a fire that burns itself out.
        </p>
        {CLASS_NOTE}
      </>
    ),
    examples: [0, 32, 160, 8],
  },
  {
    id: 'class2',
    label: 'Class II',
    applies: r => wolframClass(r) === 2,
    verdict: classVerdict(2),
    body: (
      <>
        <p>
          A class II rule settles into simple structures that stay put or repeat, often separated by empty space, or
          into a pattern that just slides along. A change to one starting cell stays local instead of spreading
          everywhere. Most rules, 65 of the 88 essentially different ones, are class II.
        </p>
        {CLASS_NOTE}
      </>
    ),
    examples: [108, 4, 50, 184],
  },
  {
    id: 'class3',
    label: 'Class III',
    applies: r => wolframClass(r) === 3,
    verdict: classVerdict(3),
    body: (
      <>
        <p>
          A class III rule looks random and never settles down. Change one starting cell and the difference spreads
          outward in a growing triangle. Rule 30 is so unpredictable that it was used to make random numbers.
        </p>
        {CLASS_NOTE}
      </>
    ),
    examples: [30, 45, 90, 18],
  },
  {
    id: 'class4',
    label: 'Class IV',
    applies: r => wolframClass(r) === 4,
    verdict: classVerdict(4),
    body: (
      <>
        <p>
          A class IV rule sits between order and chaos. Small structures, often called gliders, travel across a regular
          background and collide in complicated ways. Matthew Cook proved that rule 110 is universal: with the right
          starting row it can simulate any computer.
        </p>
        {CLASS_NOTE}
      </>
    ),
    examples: [110, 54, 41, 106],
  },
  {
    id: 'neighbors',
    label: NEIGHBORS_ONLY,
    applies: isNeighborsOnly,
    verdict: r => isNeighborsOnly(r)
      ? `Rule ${r} is ${NEIGHBORS_ONLY.toLowerCase()}: it never looks at the middle cell.`
      : `Rule ${r} looks at the middle cell, so it is not ${NEIGHBORS_ONLY.toLowerCase()}.`,
    body: (
      <>
        <p>
          A {NEIGHBORS_ONLY.toLowerCase()} rule decides each new cell from its left and right neighbors alone and
          ignores the cell itself. In the rule bits, patterns that differ only in the middle (such as 101 and 111) always
          give the same answer. Sixteen rules work this way, including rule 90 (left XOR right).
        </p>
        <p>
          Because a cell only listens to cells one step to each side, the picture splits like a checkerboard: color each
          cell by whether its column plus its row number is even or odd, and each color is computed only from cells of
          the same color. The two halves run side by side and never affect each other. Turn on the even and odd colors
          to see it, then re-randomize one color's starting cells and watch the other color stay exactly the same.
        </p>
      </>
    ),
    examples: [90, 165, 250, 10],
  },
];
