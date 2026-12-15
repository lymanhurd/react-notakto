import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../shared/theme.css';
import '../../shared/play.css';
import '../../daily/daily.css';
import './cdaily.css';
import ComputingDaily from './ComputingDaily';
import SiteFooter from '../../shared/SiteFooter';
import LessonTop from '../LessonTop';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Failed to find root element');

createRoot(rootElement).render(
  <StrictMode>
    <div className="page">
      <LessonTop />
      <ComputingDaily />
      <SiteFooter showStore={false} />
    </div>
  </StrictMode>
);
