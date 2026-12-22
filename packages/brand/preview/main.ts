/**
 * Every simulated life in every style, for judging by eye: `npm run styles`.
 * Not part of the app. Add ?night for the dark stock, ?card=wave for one style
 * and ?seed=5 for other lives.
 */
import '../src/css/tokens.css';
import { explain, paint } from '@aurascope/model';
import { LIVES, simulate } from '@aurascope/model/simulate';
import { CARDS } from '../src/cards';

const TODAY = '2026-12-22';
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 3);
document.documentElement.dataset.theme = params.has('night') ? 'dark' : 'light';

const style = document.createElement('style');
style.textContent = `
  body { margin: 0; padding: 16px; background: var(--ground); color: var(--ink); font: 14px/1.4 system-ui; }
  main { display: grid; grid-template-columns: repeat(7, minmax(120px, 1fr)); gap: 16px; }
  figure { margin: 0; }
  canvas { width: 100%; aspect-ratio: 1179 / 2556; border-radius: 12px; display: block; }`;
document.head.append(style);
const main = document.body.appendChild(document.createElement('main'));

const only = params.get('card');
for (const card of CARDS.filter((c) => !only || c.id === only)) {
  for (const life of LIVES) {
    const history = simulate(life, TODAY, { seed });
    const figure = main.appendChild(document.createElement('figure'));
    const canvas = figure.appendChild(document.createElement('canvas'));
    const caption = figure.appendChild(document.createElement('figcaption'));
    caption.textContent = `${card.name}, ${life}`;
    caption.title = explain(history, TODAY).join(' ');
    const start = performance.now();
    card.paint(canvas, paint(history, TODAY));
    canvas.dataset.ms = String(Math.round(performance.now() - start));
  }
}
