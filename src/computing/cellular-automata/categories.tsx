import type { ReactNode } from 'react';
import {
  isAffine, isBijective, isLinear, isNeighborsOnly, isSurjective, linearFormula, ringCollision, shortestOrphan, wolframClass,
} from './logic';
import { Cite } from './references';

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
    This page follows <Cite to="martinez">Genaro Martínez's 2013 table</Cite> of the 88 essentially different rules,
    which uses <Cite to="nksClasses">Wolfram's four classes</Cite>. Other authors place a few rules differently:{' '}
    <Cite to="liPackard">Li and Packard (1990)</Cite>, for example, call rule 41 periodic and rules 54, 106 and even
    110 chaotic.
  </p>
);

const TWO_D_NOTE = (
  <p className="ca-note">
    No test like this exists for two-dimensional rules: <Cite to="kari2d">Jarkko Kari proved</Cite> that no algorithm
    can decide whether a 2D rule is bijective (1990) or surjective (1994).
  </p>
);

/** Two rows on the smallest ring that share an image, as words. */
const collisionText = (rule: number) => {
  const pair = ringCollision(rule);
  if (!pair) return 'some different rows turn into the same next row';
  const [a, b] = pair;
  return a.length === 1
    ? `the all-${a} row and the all-${b} row turn into the same row`
    : `the rows that repeat ${a} and ${b} forever turn into the same row`;
};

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
      : `Rule ${r} is not bijective: ${collisionText(r)}, so information is lost.`,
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
        <p>
          For most functions, being injective doesn't make a function surjective. Cellular automata are special:{' '}
          <Cite to="hedlund">Hedlund (1969)</Cite> showed that a rule that never sends two different endless rows to the
          same row is automatically bijective, and running it backwards is again a cellular automaton.
        </p>
        <p>
          <strong>A finite test.</strong> For the elementary rules it is enough to try small rings: a rule is bijective
          exactly when no two different rows on a ring of 4 or fewer cells turn into the same next row. Rings of 4 are
          really needed: rule 184 first fails on 4 cells. Blocks of cells can't give this test, because for a surjective
          rule every block of n cells has exactly four blocks of n + 2 cells that produce it, bijective or not.
        </p>
        {TWO_D_NOTE}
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
      : `Rule ${r} is not surjective: the block ${shortestOrphan(r)} can only ever appear in the starting row.`,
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
        <p>
          <strong>A finite test.</strong> <Cite to="hedlund">Hedlund (1969)</Cite> showed that a rule is surjective
          exactly when every block of n cells is produced by the same number of blocks of n + 2 cells: four for an
          elementary rule (k<sup>2r</sup> in general). For the elementary rules a single length is enough: a rule is
          surjective exactly when every block of 9 cells has a preimage. Nine is really needed: rules 37, 91, 164 and 218
          have no shorter Garden of Eden block.
        </p>
        <p>
          For any number of states k and radius r some such length exists, because the Garden of Eden blocks can be
          recognized by a finite automaton (<Cite to="amorosoPatt">Amoroso and Patt, 1972</Cite>). No simple formula in k
          and r is known, though: the best results are upper bounds (<Cite to="kariVanierZeume">Kari, Vanier and
          Zeume, 2009</Cite>), and the exact length is found by search, as it was for the 9 here.
        </p>
        {TWO_D_NOTE}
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
          A linear rule finds each new cell by adding up a subset of the left, middle and right neighbors modulo 2 or
          equivalently taking their exclusive or (XOR). The linear rules are: 0, 60, 90, 102, 150, 170, 204 and 240.
          Their flipped versions (255, 195, 165, 153, 105, 85, 51 and 15) are called affine.
        </p>
        <p>
          Linear rules obey superposition: XOR two starting rows together, and the whole evolution is the XOR of the two
          evolutions. That is why rule 90, left XOR right, turns a single cell into Pascal's triangle modulo 2, which,
          taken in the infinite limit, reproduces the Sierpinski Gasket.
        </p>
      </>
    ),
    examples: [0, 60, 90, 102, 150, 170, 204, 240],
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
