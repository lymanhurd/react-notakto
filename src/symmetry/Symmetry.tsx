import '../shared/theme.css';
import '../landing/landing.css';
import './symmetry.css';
import { demos } from './demos';
import SiteFooter from '../shared/SiteFooter';

/**
 * Landing page for the Symmetry course, laid out like the Games and Computing pages. It is not
 * linked from any menu or landing page and asks search engines not to index it (see `noindex`
 * in src/shared/seo.ts) until it is ready.
 */
const Symmetry = () => (
  <>
    <header className="brand-band">
      <div className="brand-inner">
        <nav className="brand-nav" aria-label="Site">
          <a href="/">Games</a>
          <a href="/computing/">Computing</a>
          <a href="/about/">About</a>
          <a href="/contact/">Contact</a>
        </nav>
        <div className="brand-hero">
          <img className="brand-badge" src="/images/logo-badge.webp" alt="" width="240" height="238" />
          <div className="brand-text">
            <h1>Symmetry</h1>
            <p className="brand-sub">Turn It, Flip It, Slide It</p>
            <p className="brand-tagline">Interactive explorations of the mathematics of patterns.</p>
          </div>
        </div>
      </div>
    </header>

    <div className="page landing">
      <main id="main">
        <aside className="wip-note" aria-label="Course news">
          <p>
            <strong>This course is brand new.</strong> Demos on the symmetries of the capital letters and of
            frieze patterns are ready to explore, with more to follow.
          </p>
        </aside>

        <section id="demos" aria-labelledby="demos-heading">
          <p className="eyebrow">Explore free, right in your browser</p>
          <h2 id="demos-heading" className="section-heading">The demos</h2>
          <ul className="game-list">
            {demos.map(demo => (
              <li key={demo.href}>
                <a className={`game-card${demo.isNew ? ' is-new' : ''}`} href={demo.href}>
                  {demo.isNew && <span className="new-ribbon">New</span>}
                  <h3>{demo.title}</h3>
                  <p>{demo.description}</p>
                  {demo.tags && demo.tags.length > 0 && (
                    <ul className="tags">
                      {demo.tags.map(tag => <li key={tag}>{tag}</li>)}
                    </ul>
                  )}
                  <span className="play">Explore <span aria-hidden="true">→</span></span>
                </a>
              </li>
            ))}
            <li>
              <div className="game-card coming-soon">
                <h3>More coming soon</h3>
                <p>New demos will appear here as they're added.</p>
              </div>
            </li>
          </ul>
        </section>

        <section className="about-teaser" aria-labelledby="about-heading">
          <p className="eyebrow">About</p>
          <h2 id="about-heading" className="section-heading">The class behind the demos</h2>
          <p>
            <strong>Symmetry</strong> asks one question: what can you do to a pattern that leaves it looking
            exactly the same? It follows that question from the letters of the alphabet to friezes, wallpaper,
            and tilings that never repeat. It grew out of a class Lyman and Glenn Hurd taught for students in
            the MIT Educational Studies Program (Cascade, 2026).
          </p>
        </section>
      </main>

      <SiteFooter showStore={false} />
    </div>
  </>
);

export default Symmetry;
