import '../shared/theme.css';
import './landing.css';
import { games } from './games';
import SiteFooter from '../shared/SiteFooter';
import Welcome from './Welcome';
import DailyTeaser from './DailyTeaser';
import CourseSwitch from '../shared/CourseSwitch';
import { CONTACT_EMAIL, STORE_URL, contactClickAttrs, storeClickAttrs } from '../shared/links';

const Landing = () => (
  <>
    <header className="brand-band">
      <div className="brand-inner">
        <nav className="brand-nav" aria-label="Site">
          <a href="#games">Games</a>
          <a href="/computing/">Computing</a>
          <a href="/about/">About</a>
          <a href="#contact">Contact</a>
          <a href={STORE_URL} target="_blank" rel="noopener" {...storeClickAttrs('home-nav')}>
            Store <span aria-hidden="true">↗</span>
            <span className="visually-hidden"> (opens Teachers Pay Teachers in a new tab)</span>
          </a>
        </nav>
        <div className="brand-hero">
          <img className="brand-badge" src="/images/logo-badge.webp" alt="" width="240" height="238" />
          <div className="brand-text">
            <h1>Lyman's Logic Games</h1>
            <p className="brand-sub">Math Enrichment, Game Theory &amp; Logic Puzzles</p>
            <p className="brand-tagline">Fun, visual, and playable resources for Grades 5–10.</p>
            <p className="brand-store">
              Teaching with these games?{' '}
              <a href={STORE_URL} target="_blank" rel="noopener" {...storeClickAttrs('home-header')}>
                Get the classroom worksheets
              </a>
            </p>
            <CourseSwitch current="games" />
          </div>
        </div>
      </div>
    </header>

    <div className="page landing">
      <main>
        <Welcome />
        <aside className="wip-note" aria-label="Site news">
          <p>
            <strong>This site is a work in progress.</strong> More explanation tying the games together is on the
            way, and maybe a new game or two, so check back often.
          </p>
          <a href="/about/">What's planned</a>
        </aside>
        <DailyTeaser />
        <section id="games" aria-labelledby="games-heading">
          <p className="eyebrow">Play free, right in your browser</p>
          <h2 id="games-heading" className="section-heading">The games</h2>
          <ul className="game-list">
            {games.map(game => (
              <li key={game.href}>
                <a className={`game-card${game.isNew ? ' is-new' : ''}`} href={game.href}>
                  {game.isNew && <span className="new-ribbon">New</span>}
                  <h3>{game.title}</h3>
                  <p>{game.description}</p>
                  {game.tags && game.tags.length > 0 && (
                    <ul className="tags">
                      {game.tags.map(tag => (
                        <li key={tag}>{tag}</li>
                      ))}
                    </ul>
                  )}
                  <span className="play">
                    Play <span aria-hidden="true">→</span>
                  </span>
                </a>
              </li>
            ))}
            <li>
              <a className="game-card" href="/sum/">
                <h3>Game Sums</h3>
                <p>
                  Play two games side by side, moving in one of them each turn. A tracker shows each game's nimber
                  and their Nim sum, the key to the Grand Tournament.
                </p>
                <ul className="tags">
                  <li>vs. computer</li>
                  <li>Mix and match</li>
                </ul>
                <span className="play">
                  Play <span aria-hidden="true">→</span>
                </span>
              </a>
            </li>
            <li>
              <div className="game-card coming-soon">
                <h3>More coming soon</h3>
                <p>New games will appear here as they're added.</p>
              </div>
            </li>
          </ul>
        </section>

        <section className="store-callout computing-callout" aria-labelledby="computing-heading">
          <div>
            <p className="eyebrow">New course</p>
            <h2 id="computing-heading">Computing in the Small</h2>
            <p>
              How much can a tiny program do? Explore cellular automata and other simple systems that turn out to be
              as powerful as any computer.
            </p>
          </div>
          <a className="store-button" href="/computing/" data-umami-event="computing-click"
            data-umami-event-location="home-panel">
            Explore the course <span aria-hidden="true">→</span>
          </a>
        </section>

        <section className="store-callout" aria-labelledby="store-heading">
          <div>
            <p className="eyebrow">For teachers</p>
            <h2 id="store-heading">Classroom worksheets</h2>
            <p>
              Strategy packets and worksheets that go with these games, with warm-up puzzles, practice boards and
              answer keys, are available in the Lyman's Logic Games store on <em>Teachers Pay Teachers</em>.
            </p>
          </div>
          <a className="store-button" href={STORE_URL} target="_blank" rel="noopener" {...storeClickAttrs('home-panel')}>
            Visit the store <span aria-hidden="true">↗</span>
            <span className="visually-hidden"> (opens Teachers Pay Teachers in a new tab)</span>
          </a>
        </section>

        <section className="about-teaser" aria-labelledby="about-heading">
          <p className="eyebrow">About</p>
          <h2 id="about-heading" className="section-heading">The class behind the games</h2>
          <p>
            These games form the arc of <strong>The Mathematics of Games</strong>, a class I've taught for students
            in the MIT Educational Studies Program and at the Wolfram Summer Research Program.{' '}
            <a href="/about/">Read more about me and the class</a>.
          </p>
        </section>

        <section id="contact" className="contact" aria-labelledby="contact-heading">
          <div>
            <p className="eyebrow">Contact</p>
            <h2 id="contact-heading">Questions, ideas or classroom stories?</h2>
            <p>
              I'd love to hear how you're using these games, and I'm happy to answer questions about the worksheets.
            </p>
          </div>
          <a className="contact-button" href={`mailto:${CONTACT_EMAIL}`} {...contactClickAttrs('home-contact')}>
            {CONTACT_EMAIL}
          </a>
        </section>
      </main>

      <SiteFooter showStore={false} />
    </div>
  </>
);

export default Landing;
