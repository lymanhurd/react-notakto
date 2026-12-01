import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import Computing from './Computing';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Failed to find root element');

createRoot(rootElement).render(
  <StrictMode>
    <Computing />
  </StrictMode>
);
