/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  AURA_TOKENS,
  INK_TOKENS,
  MATERIAL_TOKENS,
  MOOD_TOKENS,
  SPACING_TOKENS,
  STOCK_TOKENS,
  TYPE_SCALE_TOKENS,
  TYPE_TOKENS,
} from './tokens';

/**
 * The token lists in tokens.ts are names only; tokens.css holds the values.
 * These tests are what stop the two from drifting apart — and stop the night
 * stock, which CSS forces us to write twice, from becoming two night stocks.
 */

/** The declarations in the first block opened by `selector`, as name → value. */
function block(css: string, selector: string): Map<string, string> {
  const start = css.indexOf(selector);
  if (start < 0) throw new Error(`no block for ${selector}`);
  const open = css.indexOf('{', start);
  let depth = 0;
  let end = open;
  for (; end < css.length; end++) {
    if (css[end] === '{') depth++;
    if (css[end] === '}' && --depth === 0) break;
  }
  const body = css.slice(open + 1, end).replace(/\/\*[\s\S]*?\*\//g, '');
  const decls = new Map<string, string>();
  for (const m of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    decls.set(m[1], m[2].replace(/\s+/g, ' ').trim());
  }
  return decls;
}

const tokensCss = readFileSync(new URL('./css/tokens.css', import.meta.url), 'utf8');

const day = block(tokensCss, ':root {');
const nightPreferred = block(tokensCss, ":root:not([data-theme='light']) {");
const nightStamped = block(tokensCss, ":root[data-theme='dark'] {");
const canvasDay = block(tokensCss, '.surface-canvas {');
const canvasNightPreferred = block(tokensCss, ":root:not([data-theme='light']) .surface-canvas {");
const canvasNightStamped = block(tokensCss, ":root[data-theme='dark'] .surface-canvas {");

const listed = new Set<string>([
  ...STOCK_TOKENS,
  ...INK_TOKENS,
  ...AURA_TOKENS,
  ...MOOD_TOKENS,
  ...TYPE_TOKENS,
  ...TYPE_SCALE_TOKENS,
  ...SPACING_TOKENS,
  ...MATERIAL_TOKENS,
]);

describe('brand tokens', () => {
  it('defines every token tokens.ts names', () => {
    const missing = [...listed].filter((name) => !day.has(name));
    expect(missing).toEqual([]);
  });

  it('names every token tokens.css defines', () => {
    const unlisted = [...day.keys()].filter((name) => !listed.has(name));
    expect(unlisted).toEqual([]);
  });

  it('writes the night stock identically both times', () => {
    expect(Object.fromEntries(nightStamped)).toEqual(Object.fromEntries(nightPreferred));
  });

  it('only redefines, at night, tokens the day stock already has', () => {
    const strays = [...nightPreferred.keys()].filter((name) => !day.has(name));
    expect(strays).toEqual([]);
  });

  it('writes the canvas surface’s night identically both times', () => {
    expect(Object.fromEntries(canvasNightStamped)).toEqual(Object.fromEntries(canvasNightPreferred));
  });

  it('only remaps tokens the brand already has on the canvas surface', () => {
    const strays = [...canvasDay.keys(), ...canvasNightPreferred.keys()].filter((name) => !day.has(name));
    expect(strays).toEqual([]);
  });
});
