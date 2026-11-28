import Game from './Game';
import SiteFooter from './shared/SiteFooter';
import HowToPlay from './shared/HowToPlay';

const App = () => (
  <div className="page">
    <div className="page-top">
      <nav aria-label="Home"><a className="back-link" href="/">← Lyman's Logic Games</a></nav>
      <HowToPlay game="notakto" />
    </div>

    <main id="main">
      <Game />
    </main>

    <SiteFooter />
  </div>
);

export default App;
