const ESP_URL = 'https://esp.mit.edu/';
const WSRP_URL = 'https://education.wolfram.com/summer-research-high-school/';

/** One step in the arc of the Mathematics of Games class, linked to its game(s). */
const arc: { games: { title: string; href: string }[]; idea: string }[] = [
  {
    games: [{ title: 'Race to 21', href: '/race-to-21/' }],
    idea: 'The warm-up: work backwards from the goal to find the safe numbers, the idea behind every game that follows.',
  },
  {
    games: [{ title: 'Nim', href: '/nim/' }],
    idea: 'The real test of working backwards: binary numbers and the "nim-sum" tell you exactly which positions are safe.',
  },
  {
    games: [{ title: 'Silver Dollar Game', href: '/silver/' }],
    idea: 'A game that looks new but turns out to be Nim in disguise, once you see it the right way.',
  },
  {
    games: [{ title: "Wythoff's Nim", href: '/wythoff/' }],
    idea: 'One extra kind of move, and the safe positions suddenly follow the golden ratio.',
  },
  {
    games: [
      { title: 'Kayles', href: '/kayles/' },
      { title: "Grundy's Game", href: '/grundy/' },
    ],
    idea: 'The Sprague–Grundy theorem: every game of this kind secretly behaves like a single Nim pile.',
  },
  {
    games: [{ title: 'Chomp', href: '/chomp/' }],
    idea: 'Strategy stealing: proving the first player can always win, without knowing how.',
  },
  {
    games: [
      { title: 'Misère Nim', href: '/misere-nim/' },
      { title: 'NoTakTo', href: '/notakto/' },
    ],
    idea: 'Flip the rules so the last move loses, and the mathematics changes in surprising ways.',
  },
];

export default function About() {
  return (
    <main className="about-page">
      <p className="eyebrow">About</p>
      <h1>Hi, I'm Lyman Hurd</h1>

      <div className="about-intro">
        <figure className="about-photo">
          <img
            src="/images/lyman-bubble-1200.webp"
            srcSet="/images/lyman-bubble-640.webp 640w, /images/lyman-bubble-1200.webp 1200w"
            sizes="(max-width: 720px) 100vw, 420px"
            width="1200"
            height="904"
            alt="Lyman leaning in to blow a giant, rainbow-swirled soap bubble out of a large ring-shaped bubble frame."
          />
          <figcaption>Math is everywhere, even in a giant soap bubble.</figcaption>
        </figure>
        <div className="about-body">
          <p>
            I'm a mathematician, software architect and longtime enrichment educator who loves turning deep
            mathematical ideas into playable games and visual puzzles. I've taught hands-on workshops to middle
            and high school students through the{' '}
            <a href={ESP_URL} target="_blank" rel="noopener"><strong>MIT Educational Studies Program</strong></a>{' '}
            (Splash, Spark, Cascade and HSSP) and <strong>Google Tech Day</strong>, and spent three summers mentoring
            high school researchers at the{' '}
            <a href={WSRP_URL} target="_blank" rel="noopener"><strong>Wolfram Summer Research Program</strong></a>.
          </p>
          <p>
            My teaching philosophy is <strong>“play first, formalize second.”</strong> Students start by playing
            and spotting patterns before they meet any heavy notation. The best moment is watching a student go
            from guessing moves to discovering the hidden symmetry behind a game, and realizing they can beat the
            computer every single time.
          </p>
        </div>
      </div>

      <section className="about-section" aria-labelledby="class-heading">
        <h2 id="class-heading">The Mathematics of Games</h2>
        <p>
          The games on this site aren't a random collection. Together they form the arc of a class I call{' '}
          <strong>The Mathematics of Games</strong>, which I've taught several times, for students in the MIT
          Educational Studies Program and at the Wolfram Summer Research Program. Each game introduces one big
          idea and sets up the next:
        </p>
        <ol className="arc">
          {arc.map(step => (
            <li key={step.games[0].href}>
              <strong>
                {step.games.map((g, i) => (
                  <span key={g.href}>
                    {i > 0 && ' and '}
                    <a href={g.href}>{g.title}</a>
                  </span>
                ))}
              </strong>
              <span>{step.idea}</span>
            </li>
          ))}
        </ol>
        <p>
          This site is a work in progress. I'm adding more explanation that ties the games together, so you can
          follow the same path the class takes, and there may be new games along the way. Check back often!
        </p>
      </section>

      <section className="about-section" aria-labelledby="background-heading">
        <h2 id="background-heading">Background</h2>
        <div className="about-grid">
          <p>
            Outside the classroom, I was a postdoctoral researcher in chaotic dynamical systems and cellular
            automata at the University of Maryland, then spent more than three decades as a research scientist
            and software engineer, including nearly nine years at Google/YouTube. I'm the author of{' '}
            <em>Fractal Image Compression</em> and an inventor on five U.S. patents. I live in Concord, New
            Hampshire, and when I'm not designing math games I enjoy aviation.
          </p>
          <ul className="about-facts">
            <li><strong>Ph.D. in Mathematics</strong> Princeton University</li>
            <li><strong>B.S. in Mathematics</strong> MIT</li>
            <li><strong>Postdoctoral Fellow</strong> University of Maryland</li>
            <li>
              <strong>Teaching</strong>{' '}
              <a href={ESP_URL} target="_blank" rel="noopener">MIT ESP</a> · Google Tech Day ·{' '}
              <a href={WSRP_URL} target="_blank" rel="noopener">Wolfram Summer Research Program</a>
            </li>
          </ul>
        </div>
      </section>
    </main>
  );
}
