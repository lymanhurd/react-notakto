import { SECTION_HOME, sectionFromVisit } from './section';

/**
 * Back link for pages shared by both sections (About, Contact, Privacy,
 * Accessibility): it returns to the section the visitor came from.
 */
const SectionBackLink = () => {
  const home = SECTION_HOME[sectionFromVisit()];
  return (
    <nav aria-label="Home">
      <a className="back-link" href={home.href}>← {home.label}</a>
    </nav>
  );
};

export default SectionBackLink;
