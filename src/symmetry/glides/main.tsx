import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import GlideSymmetries from './GlideSymmetries';
import SymmetryTop from '../SymmetryTop';
import SiteFooter from '../../shared/SiteFooter';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Failed to find root element');

createRoot(rootElement).render(
  <StrictMode>
    <div className="page">
      <SymmetryTop />
      <GlideSymmetries />
      <SiteFooter showStore={false} />
    </div>
  </StrictMode>
);
