import type { ReactNode } from 'react';

/** Sources cited on the Turing machines page, in the order of the list at the bottom. */
const REFERENCES = {
  turing: {
    id: 'ref-turing',
    cite: 'Alan M. Turing, "On Computable Numbers, with an Application to the Entscheidungsproblem," Proceedings of the London Mathematical Society s2-42(1), 230–265 (1936).',
    url: 'https://doi.org/10.1112/plms/s2-42.1.230',
  },
  churchTuring: {
    id: 'ref-church-turing',
    cite: 'B. Jack Copeland, "The Church-Turing Thesis," Stanford Encyclopedia of Philosophy.',
    url: 'https://plato.stanford.edu/entries/church-turing/',
  },
  rado: {
    id: 'ref-rado',
    cite: 'Tibor Radó, "On Non-Computable Functions," Bell System Technical Journal 41(3), 877–884 (1962).',
    url: 'https://ieeexplore.ieee.org/document/6769603',
  },
  linRado: {
    id: 'ref-lin-rado',
    cite: 'Shen Lin and Tibor Radó, "Computer Studies of Turing Machine Problems," Journal of the ACM 12(2), 196–212 (1965).',
    url: 'https://docs.bbchallenge.org/papers/LinAndRado1965.pdf',
  },
  brady: {
    id: 'ref-brady',
    cite: "Allen H. Brady, \"The Determination of the Value of Rado's Noncomputable Function Σ(k) for Four-State Turing Machines,\" Mathematics of Computation 40(162), 647–665 (1983).",
    url: 'https://www.ams.org/mcom/1983-40-162/S0025-5718-1983-0689479-6/',
  },
  marxenBuntrock: {
    id: 'ref-marxen-buntrock',
    cite: 'Heiner Marxen and Jürgen Buntrock, "Attacking the Busy Beaver 5," Bulletin of the EATCS 40, 247–251 (1990).',
    url: 'https://docs.bbchallenge.org/papers/MarxenAndBuntrock1990.html',
  },
  bbchallenge: {
    id: 'ref-bbchallenge',
    cite: 'The bbchallenge Collaboration, "Determination of the fifth Busy Beaver value," arXiv:2509.12337 (2025).',
    url: 'https://arxiv.org/abs/2509.12337',
  },
  skelet: {
    id: 'ref-skelet',
    cite: "The Busy Beaver Challenge, \"Skelet's 43 machines\" (list of the machines with their equivalents in the challenge's database).",
    url: 'https://bbchallenge.org/skelet',
  },
  xu: {
    id: 'ref-xu',
    cite: 'Chris Xu, "Skelet #17 and the fifth Busy Beaver number," arXiv:2407.02426 (2024).',
    url: 'https://arxiv.org/abs/2407.02426',
  },
  knuth: {
    id: 'ref-knuth',
    cite: 'Donald E. Knuth, "Mathematics and Computer Science: Coping with Finiteness," Science 194(4271), 1235–1242 (1976).',
    url: 'https://doi.org/10.1126/science.194.4271.1235',
  },
  quanta2024: {
    id: 'ref-quanta-2024',
    cite: 'Ben Brubaker, "With Fifth Busy Beaver, Researchers Approach Computation\'s Limits," Quanta Magazine (July 2, 2024).',
    url: 'https://www.quantamagazine.org/with-fifth-busy-beaver-researchers-approach-computations-limits-20240702/',
  },
  quanta2025: {
    id: 'ref-quanta-2025',
    cite: 'Ben Brubaker, "Busy Beaver Hunters Reach Numbers That Overwhelm Ordinary Math," Quanta Magazine (August 22, 2025).',
    url: 'https://www.quantamagazine.org/busy-beaver-hunters-reach-numbers-that-overwhelm-ordinary-math-20250822/',
  },
  mathworld: {
    id: 'ref-mathworld',
    cite: 'Eric W. Weisstein, "Busy Beaver," MathWorld, a Wolfram Resource.',
    url: 'https://mathworld.wolfram.com/BusyBeaver.html',
  },
} satisfies Record<string, { id: string; cite: string; url: string }>;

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
