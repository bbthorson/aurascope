import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { mountDeckleFilters } from '@aurascope/brand';
import '@aurascope/brand/css';
import { App } from './App';
import './styles/app.css';
import './styles/controls.css';
import './styles/home.css';
import './styles/flow.css';

// The deckle filters live in the brand package, not in index.html — any surface
// that renders a sheet gets them by importing the brand, not by pasting SVG.
mountDeckleFilters();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
