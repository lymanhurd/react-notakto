import type { ReactNode } from 'react';

/** Sources cited on the Collatz page, in the order of the list at the bottom. */
const REFERENCES = {
  lagariasOverview: {
    id: 'ref-lagarias-overview',
    cite: 'Jeffrey C. Lagarias, "The 3x+1 Problem: An Overview," in The Ultimate Challenge: The 3x+1 Problem, ed. Jeffrey C. Lagarias, American Mathematical Society, Providence RI (2010), 3–29. arXiv:2111.02635.',
    url: 'https://doi.org/10.48550/arxiv.2111.02635',
  },
  lagariasBib1: {
    id: 'ref-lagarias-bib-1',
    cite: 'Jeffrey C. Lagarias, "The 3x+1 Problem: An Annotated Bibliography (1963–1999)" (2003). arXiv:math/0309224.',
    url: 'https://doi.org/10.48550/arxiv.math/0309224',
  },
  lagariasBib2: {
    id: 'ref-lagarias-bib-2',
    cite: 'Jeffrey C. Lagarias, "The 3x+1 Problem: An Annotated Bibliography, II (2000–2009)" (2006). arXiv:math/0608208.',
    url: 'https://doi.org/10.48550/arxiv.math/0608208',
  },
  kurtzSimon: {
    id: 'ref-kurtz-simon',
    cite: 'Stuart A. Kurtz and Janos Simon, "The Undecidability of the Generalized Collatz Problem," Theory and Applications of Models of Computation (TAMC 2007), Lecture Notes in Computer Science 4484, 542–553 (2007).',
    url: 'https://doi.org/10.1007/978-3-540-72504-6_49',
  },
  barina: {
    id: 'ref-barina',
    cite: 'David Barina, "Improved Verification Limit for the Convergence of the Collatz Conjecture," The Journal of Supercomputing 81, article 810 (2025).',
    url: 'https://doi.org/10.1007/s11227-025-07337-0',
  },
  mathworld: {
    id: 'ref-mathworld',
    cite: 'Eric W. Weisstein, "Collatz Problem," MathWorld, a Wolfram Web Resource.',
    url: 'https://mathworld.wolfram.com/CollatzProblem.html',
  },
} satisfies Record<string, { id: string; cite: string; url: string }>;

export type ReferenceKey = keyof typeof REFERENCES;

/** Inline citation: a direct link to the source. */
export const Cite = ({ to, children }: { to: ReferenceKey; children: ReactNode }) => (
  <a href={REFERENCES[to].url} target="_blank" rel="noopener noreferrer">{children}</a>
);

/** Sequences in the On-Line Encyclopedia of Integer Sequences used on the page. */
const OEIS = {
  A006370: 'The 3x+1 map: n/2 for even n, 3n + 1 for odd n',
  A014682: 'The shortcut map: n/2 for even n, (3n + 1)/2 for odd n',
  A006577: 'Number of steps to reach 1',
  A008908: 'Number of numbers in the path to 1 (one more than A006577)',
  A006877: 'Starts that need more steps than any smaller start',
  A025586: 'Highest number in the path of n',
  A008884: 'The path of 27',
  A070165: 'Every path, one row per start',
} as const;

export type OeisId = keyof typeof OEIS;

/** Link to an OEIS entry, showing its A-number unless other text is given. */
export const Oeis = ({ id, children }: { id: OeisId; children?: ReactNode }) => (
  <a href={`https://oeis.org/${id}`} target="_blank" rel="noopener noreferrer" title={OEIS[id]}>{children ?? id}</a>
);

/** The full list, for the bottom of the page. */
export const ReferenceList = () => (
  <>
    <ol className="tag-references">
      {Object.values(REFERENCES).map(ref => (
        <li key={ref.id} id={ref.id}>
          {ref.cite}{' '}
          <a href={ref.url} target="_blank" rel="noopener noreferrer">{new URL(ref.url).host}</a>
        </li>
      ))}
    </ol>
    <h3 className="collatz-oeis-heading">In the On-Line Encyclopedia of Integer Sequences</h3>
    <ul className="tag-references collatz-oeis">
      {(Object.keys(OEIS) as OeisId[]).map(id => (
        <li key={id}><Oeis id={id} />: {OEIS[id]}.</li>
      ))}
    </ul>
  </>
);
