import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';

import { App } from './app';
import './index.css';

const root = document.getElementById('root')!;

if (/^\/admin(\/|$)/.test(window.location.pathname)) {
  // Visitors never download the admin's code.
  const { AdminApp } = await import('./admin/app');
  createRoot(root).render(
    <StrictMode>
      <AdminApp />
    </StrictMode>,
  );
} else {
  const site = (
    <StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </StrictMode>
  );
  // The build already put the text of the landing and privacy pages in the HTML.
  if (root.hasChildNodes()) hydrateRoot(root, site);
  else createRoot(root).render(site);
}
