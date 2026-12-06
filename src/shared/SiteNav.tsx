import { STORE_URL, storeClickAttrs } from './links';
import { withFrom, type Section } from './section';

/**
 * The menu at the top of both course landing pages. Both show the same items in
 * the same order; the one for the page you're on jumps to its list instead of
 * reloading. About and Contact remember which section you came from.
 */
const SiteNav = ({ section }: { section: Section }) => (
  <nav className="brand-nav" aria-label="Site">
    <a href={section === 'games' ? '#games' : '/#games'}>Games</a>
    <a href={section === 'computing' ? '#lessons' : '/computing/'}>Computing</a>
    <a href={withFrom('/about/', section)}>About</a>
    <a href={withFrom('/contact/', section)}>Contact</a>
    <a href={STORE_URL} target="_blank" rel="noopener" {...storeClickAttrs(`${section === 'games' ? 'home' : 'computing'}-nav`)}>
      Store <span aria-hidden="true">↗</span>
      <span className="visually-hidden"> (opens Teachers Pay Teachers in a new tab)</span>
    </a>
  </nav>
);

export default SiteNav;
