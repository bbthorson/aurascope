/**
 * Every simulated life in a style, for judging by eye: `npm run styles`.
 * Not part of the app. Add ?night for the dark stock and ?seed=3 for other lives.
 */
import '../src/css/tokens.css';
import { explain, paint } from '@aurascope/model';
import { LIVES, simulate } from '@aurascope/model/simulate';
import { paintWatercolour } from '../src/watercolour';

const TODAY = '2026-12-22';
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 3);
document.documentElement.dataset.theme = params.has('night') ? 'dark' : 'light';

const style = document.createElement('style');
style.textContent = `
  body { margin: 0; padding: 16px; background: var(--ground); color: var(--ink); font: 14px/1.4 system-ui; }
  main { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 16px; }
  figure { margin: 0; }
  canvas { width: 100%; aspect-ratio: 1; display: block; }`;
document.head.append(style);
const main = document.body.appendChild(document.createElement('main'));

for (const life of LIVES) {
  const history = simulate(life, TODAY, { seed });
  const figure = main.appendChild(document.createElement('figure'));
  const canvas = figure.appendChild(document.createElement('canvas'));
  const caption = figure.appendChild(document.createElement('figcaption'));
  caption.textContent = `${life}: ${explain(history, TODAY).join(' ')}`;
  const start = performance.now();
  paintWatercolour(canvas, paint(history, TODAY));
  canvas.dataset.ms = String(Math.round(performance.now() - start));
}
