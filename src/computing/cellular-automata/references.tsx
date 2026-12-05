import type { ReactNode } from 'react';
import { REFERENCES, type Reference, type ReferenceKey } from './referenceData';

/** Inline citation: a direct link to the source when there is one, otherwise to the list below. */
export const Cite = ({ to, children }: { to: ReferenceKey; children: ReactNode }) => {
  const ref: Reference = REFERENCES[to];
  return ref.url
    ? <a href={ref.url} target="_blank" rel="noopener noreferrer">{children}</a>
    : <a href={`#${ref.id}`}>{children}</a>;
};

/** The full list, for the bottom of the page. */
export const ReferenceList = () => (
  <ol className="ca-references">
    {Object.values(REFERENCES).map((ref: Reference) => (
      <li key={ref.id} id={ref.id}>
        {ref.cite}
        {ref.url && <>{' '}<a href={ref.url} target="_blank" rel="noopener noreferrer">{new URL(ref.url).host}</a></>}
      </li>
    ))}
  </ol>
);
