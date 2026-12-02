/**
 * Android app links: website addresses that open in the app (declared in app.config.js, verified by the site's
 * /.well-known/assetlinks.json). Most website paths are the app's own routes; the few that differ are rewritten here
 * (used by src/app/+native-intent.tsx). Anything else is returned unchanged.
 */

/** Path prefixes and exact paths of the website the app claims. Kept in step with the routes below. */
export const APP_LINK_PATH_PREFIXES = ['/invitations/', '/groups/', '/events/'];
export const APP_LINK_PATHS = ['/search', '/dashboard'];

const REWRITES: [RegExp, (match: RegExpMatchArray) => string][] = [
  // The website's home after sign-in, and its group list, are the app's first tab.
  [/^\/(dashboard|groups)\/?$/, () => '/'],
  // New event: the website's path ends in /create, the app's in /new.
  [/^\/groups\/([^/]+)\/events\/create\/?$/, (match) => `/groups/${match[1]}/events/new`],
  // The event's calendar file (or any deeper website-only path) opens the event, which has "Add to calendar".
  [/^\/events\/(\d+)\/(?!edit\/?$).+$/, (match) => `/events/${match[1]}`],
];

/**
 * The app route for an incoming website link (https URL) or bare path. Other links, such as the app's own
 * `summitsync://…` scheme, are returned untouched for Expo Router to resolve as usual.
 */
export function appPathFor(incoming: string): string {
  const match = /^(?:https?:\/\/[^/?#]*)?(\/[^?#]*)?([?#].*)?$/i.exec(incoming);

  if (!match) {
    return incoming;
  }

  const path = match[1] ?? '/';
  const rest = match[2] ?? '';

  for (const [pattern, rewrite] of REWRITES) {
    const found = path.match(pattern);

    if (found) {
      return rewrite(found) + rest;
    }
  }

  return path + rest;
}
