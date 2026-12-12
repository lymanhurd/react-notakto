import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import FriezeSymmetries from './FriezeSymmetries';
import SymmetryTop from '../SymmetryTop';
import SiteFooter from '../../shared/SiteFooter';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Failed to find root element');

createRoot(rootElement).render(
  <StrictMode>
    <div className="page">
      <SymmetryTop />
      <FriezeSymmetries />
      <SiteFooter showStore={false} />
    </div>
  </StrictMode>
);
