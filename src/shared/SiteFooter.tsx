import VersionInfo from './VersionInfo';
import { applyA11y } from './a11yPrefs';

// Every page has the footer, so this puts the saved accommodation settings on every page.
applyA11y();
import { useBadgeBaseline } from './useBadgeBaseline';
import { STORE_URL, contactClickAttrs, storeClickAttrs } from './links';
import { currentSection, withFrom } from './section';
import { WORKSHEETS, withUtm } from './seo';

/** "nim", "silver", … from the current path, for tagging analytics events. */
function pageName(): string {
  return window.location.pathname.split('/').filter(Boolean)[0] ?? 'home';
}

/** Key into WORKSHEETS: the first part of the path, or "computing/<lesson>" on a lesson page. */
function worksheetKey(): string {
  const parts = window.location.pathname.split('/').filter(Boolean);
  return parts[0] === 'computing' && parts[1] ? `computing/${parts[1]}` : (parts[0] ?? 'home');
}

/**
 * Footer shared by every page: a note pointing teachers to the worksheet store,
 * the Lyman's Logic Games badge, About/Contact links and build info. The front
 * page has its own, larger store panel, so it passes showStore={false}.
 *
 * Every page has this footer, so it is also where badges already earned are noted
 * when a page opens: a game then announces only the badges its own result earns.
 */
const SiteFooter = ({ showStore = true }: { showStore?: boolean }) => {
  useBadgeBaseline();
  const section = currentSection();
  const page = pageName();
  const sheetKey = worksheetKey();
  const worksheets = WORKSHEETS[sheetKey] ?? [];
  const noun = page === 'computing' ? 'lesson' : 'game';
  return (
  <>
    {showStore && (
      <aside className="store-note" aria-label="Classroom worksheets">
        {worksheets.length ? (
          <p>
            <strong>Teaching with this {noun}?</strong>{' '}
            {worksheets.length > 1 ? 'It has two classroom packets with answer keys' : 'It has a classroom packet with an answer key'}
            {' '}on <em>Teachers Pay Teachers</em>:{' '}
            {worksheets.map((w, i) => (
              <span key={w.url}>
                {i > 0 && ' and '}
                <a href={withUtm(w.url, sheetKey)} target="_blank" rel="noopener"
                  {...storeClickAttrs(`game-page-packet:${sheetKey}`)}>
                  {w.title}<span className="visually-hidden"> (opens Teachers Pay Teachers in a new tab)</span>
                </a>
              </span>
            ))}.
          </p>
        ) : (
          <p>
            <strong>Teaching with this game?</strong> Classroom worksheets and strategy packets are available in
            the Lyman's Logic Games store on <em>Teachers Pay Teachers</em>.
          </p>
        )}
        <a className="store-note-link" href={STORE_URL} target="_blank" rel="noopener"
          {...storeClickAttrs(`game-page:${page}`)}>
          Visit the store <span aria-hidden="true">↗</span>
          <span className="visually-hidden"> (opens Teachers Pay Teachers in a new tab)</span>
        </a>
      </aside>
    )}
    <footer className="site-footer">
      <a className="footer-brand" href="/">
        <img src="/images/logo-badge-small.webp" alt="" width="48" height="48" />
        <span>Lyman's Logic Games</span>
      </a>
      <nav className="footer-links" aria-label="Footer">
        <a href="/#games">Games</a>
        <a href="/computing/">Computing</a>
        <a href="/daily/">Daily challenge</a>
        <a href="/progress/">Progress</a>
        <a href={withFrom('/about/', section)}>About</a>
        <a href={withFrom('/contact/', section)} {...contactClickAttrs(`footer:${pageName()}`)}>Contact</a>
        <a href={withFrom('/accessibility/', section)}>Accessibility</a>
        <a href={withFrom('/privacy/', section)}>Privacy</a>
      </nav>
      <VersionInfo />
    </footer>
  </>
  );
};

export default SiteFooter;
