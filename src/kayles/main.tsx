import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../shared/theme.css';
import '../shared/play.css';
import './kayles.css';
import KaylesGame from './KaylesGame';
import SiteFooter from '../shared/SiteFooter';
import HowToPlay from '../shared/HowToPlay';
import DisplayMode from '../shared/DisplayMode';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Failed to find root element');

createRoot(rootElement).render(
  <StrictMode>
    <div className="page">
      <div className="page-top">
        <nav aria-label="Home"><a className="back-link" href="/">← Lyman's Logic Games</a></nav>
        <DisplayMode game="kayles" />
        <HowToPlay game="kayles" />
      </div>
      <main id="main">
        <KaylesGame />
      </main>
      <SiteFooter />
    </div>
  </StrictMode>
);
