import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../shared/theme.css';
import '../privacy/privacy.css';
import Accessibility from './Accessibility';
import SiteFooter from '../shared/SiteFooter';
import SectionBackLink from '../shared/SectionBackLink';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Failed to find root element');

createRoot(rootElement).render(
  <StrictMode>
    <div className="page">
      <SectionBackLink />
      <Accessibility />
      <SiteFooter showStore={false} />
    </div>
  </StrictMode>
);
