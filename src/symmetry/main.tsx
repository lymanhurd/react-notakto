import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import Symmetry from './Symmetry';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Failed to find root element');

createRoot(rootElement).render(
  <StrictMode>
    <Symmetry />
  </StrictMode>
);
