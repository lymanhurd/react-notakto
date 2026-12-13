import { ORIENT, type FriezeGroup, type Motif } from './friezes';

const ellipse = (cx: number, cy: number, rx: number, ry: number) =>
  `M${cx - rx} ${cy} a${rx} ${ry} 0 1 0 ${2 * rx} 0 a${rx} ${ry} 0 1 0 ${-2 * rx} 0 Z`;

/**
 * A right footprint, centred in the cell with its toes pointing right (along the strip): heel, ball
 * and five toes, the big toe on the upper side. It has no symmetry of its own.
 */
const FOOT = [
  ellipse(27, 51, 10, 8),
  ellipse(55, 50, 16, 11),
  ellipse(76, 39.5, 5.5, 5),
  ellipse(80, 48.5, 3.8, 3.6),
  ellipse(79, 55.5, 3.3, 3.1),
  ellipse(76.5, 61.5, 2.8, 2.6),
  ellipse(72.5, 66, 2.4, 2.2),
].join(' ');

/** The three footprint "letters" (see FOOTPRINT_CATEGORY in friezes.ts). */
const GLYPHS: Record<string, string[]> = {
  foot: ['translate(0 24)'],
  feet: [
    'translate(0 24)',
    'translate(0 100) scale(1 -1) translate(0 24)',
  ],
  footUp: ['translate(50 50) scale(1.25) rotate(-90) translate(-50 -50)'],
};

const CELLS = 4;

function Print({ m, k }: { m: Motif; k: number }) {
  return (
    <g transform={`translate(${k * 100} 0)${ORIENT[m.o]}`}>
      {GLYPHS[m.letter].map((t, i) => <path key={i} d={FOOT} transform={t} />)}
    </g>
  );
}

/** Conway's footprint picture for a frieze group: a short strip of the prints left by that way of moving. */
const Footprints = ({ g }: { g: FriezeGroup }) => (
  <svg className="frieze-footprints" viewBox={`0 0 ${CELLS * 100} 100`} role="img" aria-label={`Footprints: ${g.walk}`}>
    <line className="frieze-footprints-axis" x1={0} y1={50} x2={CELLS * 100} y2={50} />
    {Array.from({ length: CELLS }, (_, k) => <Print key={k} k={k} m={g.footprints[k % g.footprints.length]} />)}
  </svg>
);

export default Footprints;
