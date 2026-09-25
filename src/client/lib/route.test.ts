import { describe, it, expect } from 'vitest';
import { parseRoute, pathFor } from './route';

describe('parseRoute', () => {
  it('reads the three surfaces', () => {
    expect(parseRoute('/')).toEqual({ name: 'home' });
    expect(parseRoute('/read')).toEqual({ name: 'read' });
    expect(parseRoute('/table')).toEqual({ name: 'table' });
  });

  it('ignores a trailing slash', () => {
    expect(parseRoute('/read/')).toEqual({ name: 'read' });
    expect(parseRoute('/table//')).toEqual({ name: 'table' });
  });

  it('falls back to the front page rather than a 404', () => {
    expect(parseRoute('/nope')).toEqual({ name: 'home' });
    expect(parseRoute('')).toEqual({ name: 'home' });
  });

  it('routes oauth callback to the read flow', () => {
    expect(parseRoute('/oauth/callback')).toEqual({ name: 'read' });
    expect(parseRoute('/oauth/callback?code=123&state=xyz')).toEqual({ name: 'read' });
  });

  it('round-trips', () => {
    for (const name of ['home', 'read', 'table'] as const) {
      expect(parseRoute(pathFor(name)).name).toBe(name);
    }
  });
});
