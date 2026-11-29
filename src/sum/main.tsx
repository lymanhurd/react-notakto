import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../shared/theme.css';
import '../shared/play.css';
import '../nim/nim.css';
import '../kayles/kayles.css';
import '../grundy/grundy.css';
import '../chomp/chomp.css';
import '../silver/silver.css';
import '../wythoff/wythoff.css';
import './sum.css';
import SumGame from './SumGame';
import SiteFooter from '../shared/SiteFooter';
import DisplayMode from '../shared/DisplayMode';
import AccessibilityOptions from '../shared/AccessibilityOptions';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Failed to find root element');

createRoot(rootElement).render(
  <StrictMode>
    <div className="page">
      <div className="page-top">
        <nav aria-label="Home"><a className="back-link" href="/">← Lyman's Logic Games</a></nav>
        <AccessibilityOptions />
        <DisplayMode game="sum" />
      </div>
      <main id="main">
        <SumGame />
      </main>
      <SiteFooter />
    </div>
  </StrictMode>
);
