import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import CellularAutomata from './CellularAutomata';
import SiteFooter from '../../shared/SiteFooter';
import LessonTop from '../LessonTop';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Failed to find root element');

createRoot(rootElement).render(
  <StrictMode>
    <div className="page">
      <LessonTop />
      <CellularAutomata />
      <SiteFooter showStore={false} />
    </div>
  </StrictMode>
);
