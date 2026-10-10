/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * The app's side of the design system, enforced.
 *
 * Values belong to @aurascope/brand; the app's stylesheets arrange them. Each
 * rule here is one the brand README states in prose — these make them fail a
 * build instead of a review. See docs/brand.md.
 */

const here = new URL('./', import.meta.url);
const brandCss = new URL('../../../packages/brand/src/css/', import.meta.url);
const components = new URL('../components/', import.meta.url);

const read = (dir: URL, file: string) => readFileSync(new URL(file, dir), 'utf8');
const stripComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');

const appSheets = readdirSync(here)
  .filter((f) => f.endsWith('.css'))
  .map((file) => ({ file, css: stripComments(read(here, file)) }));
const brandSheets = readdirSync(brandCss)
  .filter((f) => f.endsWith('.css'))
  .map((file) => ({ file, css: stripComments(read(brandCss, file)) }));
const tsx = readdirSync(components)
  .filter((f) => f.endsWith('.tsx'))
  .map((file) => read(components, file));

/** Every `prop: value;` in a stylesheet, with the file it came from. */
function declarations(sheets: { file: string; css: string }[]) {
  return sheets.flatMap(({ file, css }) =>
    [...css.matchAll(/([\w-]+)\s*:\s*([^;{}]+)(?=[;}])/g)].map((m) => ({
      file,
      prop: m[1],
      value: m[2].trim(),
    })),
  );
}

const appDecls = declarations(appSheets);

describe('app stylesheets use the brand', () => {
  it('write no colour as a hex literal', () => {
    const offenders = appDecls
      .filter((d) => /#[0-9a-f]{3,8}\b/i.test(d.value))
      .map((d) => `${d.file}: ${d.prop}: ${d.value}`);
    expect(offenders).toEqual([]);
  });

  // A shadow's darkness is not a palette colour, so rgba() is allowed there
  // and nowhere else.
  it('use colour functions only for shadows', () => {
    const offenders = appDecls
      .filter((d) => /\b(rgb|hsl)a?\(/.test(d.value) && !d.prop.endsWith('shadow'))
      .map((d) => `${d.file}: ${d.prop}: ${d.value}`);
    expect(offenders).toEqual([]);
  });

  // Fluid one-offs may clamp(); a fixed size must be a step on the scale.
  it('take type sizes from the scale', () => {
    const offenders = appDecls
      .filter((d) => d.prop === 'font-size')
      .filter((d) => !/^(var\(--text-[\w-]+\)|clamp\(.+\)|inherit)$/.test(d.value))
      .map((d) => `${d.file}: font-size: ${d.value}`);
    expect(offenders).toEqual([]);
  });

  it('take typefaces from the brand', () => {
    const offenders = appDecls
      .filter((d) => d.prop === 'font-family')
      .filter((d) => !/^(var\(--type-[\w-]+\)|inherit)$/.test(d.value))
      .map((d) => `${d.file}: font-family: ${d.value}`);
    expect(offenders).toEqual([]);
  });
});

describe('custom properties', () => {
  // A misspelt var() is silently the empty value — the element just loses its
  // colour. So every name read must be defined somewhere: in a stylesheet, or
  // set inline from a component (style={{ '--plate': … }}).
  it('are all defined where they are read', () => {
    const defined = new Set<string>();
    for (const { css } of [...appSheets, ...brandSheets]) {
      for (const m of css.matchAll(/(--[\w-]+)\s*:/g)) defined.add(m[1]);
    }
    for (const source of tsx) {
      for (const m of source.matchAll(/['"](--[\w-]+)['"]\s*:/g)) defined.add(m[1]);
    }

    const undefinedReads = new Set<string>();
    for (const { file, css } of [...appSheets, ...brandSheets]) {
      // A read with a fallback is allowed to be unset; that is what it is for.
      for (const m of css.matchAll(/var\((--[\w-]+)\s*\)/g)) {
        if (!defined.has(m[1])) undefinedReads.add(`${file}: ${m[1]}`);
      }
    }
    expect([...undefinedReads]).toEqual([]);
  });
});

describe('surfaces that cannot read a token', () => {
  // The web manifest is JSON, so it has to copy a colour. This is the one place
  // the palette is duplicated, and this test is what keeps it from drifting.
  it('give the manifest the day stock’s ground', () => {
    const manifest = JSON.parse(
      readFileSync(new URL('../../../public/manifest.json', import.meta.url), 'utf8'),
    ) as { background_color: string; theme_color: string };
    const tokens = read(brandCss, 'tokens.css');
    const ground = tokens.match(/:root \{[\s\S]*?--ground:\s*(#[0-9a-f]+);/i)?.[1];

    expect(ground).toBeTruthy();
    expect(manifest.background_color).toBe(ground);
    expect(manifest.theme_color).toBe(ground);
  });
});
