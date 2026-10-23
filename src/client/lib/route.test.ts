import { describe, it, expect } from 'vitest';
import { parseRoute, pathFor } from './route';

describe('parseRoute', () => {
  it('reads the surfaces', () => {
    expect(parseRoute('/')).toEqual({ name: 'home' });
    expect(parseRoute('/read')).toEqual({ name: 'read' });
    expect(parseRoute('/table')).toEqual({ name: 'table' });
    expect(parseRoute('/week')).toEqual({ name: 'week' });
  });

  it('ignores a trailing slash', () => {
    expect(parseRoute('/read/')).toEqual({ name: 'read' });
    expect(parseRoute('/table//')).toEqual({ name: 'table' });
  });

  it('falls back to the front page rather than a 404', () => {
    expect(parseRoute('/nope')).toEqual({ name: 'home' });
    expect(parseRoute('')).toEqual({ name: 'home' });
  });

  it('round-trips', () => {
    for (const name of ['home', 'read', 'table', 'week'] as const) {
      expect(parseRoute(pathFor(name)).name).toBe(name);
    }
  });
});
