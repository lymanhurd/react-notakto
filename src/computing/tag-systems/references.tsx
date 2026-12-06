import type { ReactNode } from 'react';

/** Sources cited on the tag systems page, in the order of the list at the bottom. */
const REFERENCES = {
  post: {
    id: 'ref-post',
    cite: 'Emil L. Post, "Formal Reductions of the General Combinatorial Decision Problem," American Journal of Mathematics 65(2), 197–215 (1943).',
    url: 'https://doi.org/10.2307/2371809',
  },
  minsky: {
    id: 'ref-minsky',
    cite: 'Marvin L. Minsky, "Recursive Unsolvability of Post\'s Problem of \'Tag\' and Other Topics in Theory of Turing Machines," Annals of Mathematics 74(3), 437–455 (1961).',
    url: 'https://doi.org/10.2307/1970290',
  },
  cockeMinsky: {
    id: 'ref-cocke-minsky',
    cite: 'John Cocke and Marvin Minsky, "Universality of Tag Systems with P = 2," Journal of the ACM 11(1), 15–20 (1964).',
    url: 'https://dspace.mit.edu/handle/1721.1/6107',
  },
  deMol: {
    id: 'ref-de-mol',
    cite: 'Liesbeth De Mol, "Tag Systems and Collatz-like Functions," Theoretical Computer Science 390(1), 92–101 (2008).',
    url: 'https://doi.org/10.1016/j.tcs.2007.10.020',
  },
  wolfram: {
    id: 'ref-wolfram',
    cite: 'Stephen Wolfram, "After 100 Years, Can We Finally Crack Post\'s Problem of Tag? A Story of Computational Irreducibility, and More" (March 4, 2021).',
    url: 'https://writings.stephenwolfram.com/2021/03/after-100-years-can-we-finally-crack-posts-problem-of-tag-a-story-of-computational-irreducibility-and-more/',
  },
} satisfies Record<string, { id: string; cite: string; url?: string }>;

export type ReferenceKey = keyof typeof REFERENCES;

/** Inline citation: a direct link to the source. */
export const Cite = ({ to, children }: { to: ReferenceKey; children: ReactNode }) => (
  <a href={REFERENCES[to].url} target="_blank" rel="noopener noreferrer">{children}</a>
);

/** The full list, for the bottom of the page. */
export const ReferenceList = () => (
  <ol className="tag-references">
    {Object.values(REFERENCES).map(ref => (
      <li key={ref.id} id={ref.id}>
        {ref.cite}{' '}
        <a href={ref.url} target="_blank" rel="noopener noreferrer">{new URL(ref.url).host}</a>
      </li>
    ))}
  </ol>
);
