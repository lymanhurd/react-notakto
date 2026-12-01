import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import CellularAutomata from './CellularAutomata';
import SiteFooter from '../../shared/SiteFooter';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Failed to find root element');

createRoot(rootElement).render(
  <StrictMode>
    <div className="page">
      <nav aria-label="Computing in the Small"><a className="back-link" href="/computing/">← Computing in the Small</a></nav>
      <CellularAutomata />
      <SiteFooter showStore={false} />
    </div>
  </StrictMode>
);
