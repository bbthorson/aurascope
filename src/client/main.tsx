import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { onStockChange, token } from '@aurascope/brand';
import '@aurascope/brand/css';
import { Home } from './components/Home';
import './styles/home.css';

/**
 * The browser chrome takes the page's own colour, so a phone does not end the
 * page in a strip of somebody else's grey.
 *
 * Read from the token rather than written into index.html: a hex in the markup
 * is a second copy of the palette, and `docs/brand.md` is explicit that a
 * duplicated palette drifts. Re-read on a stock change so the chrome follows
 * day and night with everything else.
 */
function paintBrowserChrome() {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) return;
  const ground = token('--ground');
  if (ground) meta.content = ground;
}

paintBrowserChrome();
onStockChange(paintBrowserChrome);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Home />
  </StrictMode>,
);
