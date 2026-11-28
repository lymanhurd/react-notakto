import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../shared/theme.css';
import '../shared/play.css';
import '../nim/nim.css';
import './wythoff.css';
import WythoffGame from './WythoffGame';
import SiteFooter from '../shared/SiteFooter';
import HowToPlay from '../shared/HowToPlay';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Failed to find root element');

createRoot(rootElement).render(
  <StrictMode>
    <div className="page">
      <div className="page-top">
        <nav aria-label="Home"><a className="back-link" href="/">← Lyman's Logic Games</a></nav>
        <HowToPlay game="wythoff" />
      </div>
      <main id="main">
        <WythoffGame />
      </main>
      <SiteFooter />
    </div>
  </StrictMode>
);
