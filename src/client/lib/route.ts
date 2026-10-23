/**
 * Four surfaces, four paths.
 *
 * Real paths rather than a hash, because `not_found_handling:
 * single-page-application` in wrangler.jsonc already resolves deep links to
 * index.html — so /read is a link someone can send, and the front page is not
 * something you have to scroll past to reach the table.
 *
 * The handle is deliberately NOT in the URL. It is the person's own, the field
 * is theirs (docs/onboarding.md open #5), and a shareable /read?handle= is an
 * invitation to run readings on other people. It lives in component state and
 * in sessionStorage, both of which stay on the device.
 */

export type RouteName = 'home' | 'read' | 'table' | 'week';

export type Route = { name: RouteName };

export const PATHS: Record<RouteName, string> = {
  home: '/',
  read: '/read',
  table: '/table',
  week: '/week',
};

/** Anything we do not recognise is the front page. There is no 404 to design. */
export function parseRoute(pathname: string): Route {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === PATHS.read) return { name: 'read' };
  if (path === PATHS.table) return { name: 'table' };
  if (path === PATHS.week) return { name: 'week' };
  return { name: 'home' };
}

export function pathFor(name: RouteName): string {
  return PATHS[name];
}
