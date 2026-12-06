import '../shared/theme.css';
import '../landing/landing.css';
import { lessons } from './lessons';
import SiteFooter from '../shared/SiteFooter';
import CourseSwitch from '../shared/CourseSwitch';
import { CONTACT_EMAIL, contactClickAttrs } from '../shared/links';

/** Landing page for Computing in the Small: same layout and rules as the games landing page. */
const Computing = () => (
  <>
    <header className="brand-band">
      <div className="brand-inner">
        <nav className="brand-nav" aria-label="Site">
          <a href="#lessons">Lessons</a>
          <a href="/">Games</a>
          <a href="/about/">About</a>
          <a href="#contact">Contact</a>
        </nav>
        <div className="brand-hero">
          <img className="brand-badge" src="/images/logo-badge.webp" alt="" width="240" height="238" />
          <div className="brand-text">
            <h1>Computing in the Small</h1>
            <p className="brand-sub">Simple Rules, Surprising Machines</p>
            <p className="brand-tagline">Interactive explorations of what tiny programs can do.</p>
            <CourseSwitch current="computing" />
          </div>
        </div>
      </div>
    </header>

    <div className="page landing">
      <main>
        <aside className="wip-note" aria-label="Course news">
          <p>
            <strong>This course is brand new.</strong> Lessons on the Collatz problem, tag systems and cellular automata are ready to explore,
            with more to follow. Check back soon.
          </p>
        </aside>

        <section id="lessons" aria-labelledby="lessons-heading">
          <p className="eyebrow">Explore free, right in your browser</p>
          <h2 id="lessons-heading" className="section-heading">The lessons</h2>
          <ul className="game-list">
            {lessons.map(lesson => (
              <li key={lesson.href}>
                <a className={`game-card${lesson.isNew ? ' is-new' : ''}`} href={lesson.href}>
                  {lesson.isNew && <span className="new-ribbon">New</span>}
                  <h3>{lesson.title}</h3>
                  <p>{lesson.description}</p>
                  {lesson.tags && lesson.tags.length > 0 && (
                    <ul className="tags">
                      {lesson.tags.map(tag => (
                        <li key={tag}>{tag}</li>
                      ))}
                    </ul>
                  )}
                  <span className="play">
                    Explore <span aria-hidden="true">→</span>
                  </span>
                </a>
              </li>
            ))}
            <li>
              <div className="game-card coming-soon">
                <h3>More coming soon</h3>
                <p>New lessons will appear here as they're added.</p>
              </div>
            </li>
          </ul>
        </section>

        <section className="about-teaser" aria-labelledby="about-heading">
          <p className="eyebrow">About</p>
          <h2 id="about-heading" className="section-heading">The class behind the lessons</h2>
          <p>
            <strong>Computing in the Small</strong> looks at how very simple systems, like the 3N+1 problem, tag
            systems and cellular automata, can compute anything a computer can, and why some questions about them
            can never be answered. It grew out of a class I've taught for students in the MIT Educational Studies
            Program. <a href="/about/">Read more about me</a>.
          </p>
        </section>

        <section id="contact" className="contact" aria-labelledby="contact-heading">
          <div>
            <p className="eyebrow">Contact</p>
            <h2 id="contact-heading">Questions or ideas?</h2>
            <p>I'd love to hear how you're using these lessons, and I'm happy to answer questions.</p>
          </div>
          <a className="contact-button" href={`mailto:${CONTACT_EMAIL}`} {...contactClickAttrs('computing-contact')}>
            {CONTACT_EMAIL}
          </a>
        </section>
      </main>

      <SiteFooter showStore={false} />
    </div>
  </>
);

export default Computing;
