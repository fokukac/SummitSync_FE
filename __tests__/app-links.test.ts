import { APP_LINK_PATH_PREFIXES, APP_LINK_PATHS, appPathFor } from '@/lib/app-links';

describe('the app links declared in app.config.js', () => {
  const original = process.env.EXPO_PUBLIC_API_URL;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const appConfig = require('../app.config.js') as (input: { config: Record<string, unknown> }) => {
    android: { intentFilters: { autoVerify: boolean; data: { host: string; path?: string; pathPrefix?: string }[] }[] };
  };

  afterEach(() => {
    process.env.EXPO_PUBLIC_API_URL = original;
  });

  it('claim exactly the paths the app rewrites, on the https backend', () => {
    process.env.EXPO_PUBLIC_API_URL = 'https://summitsync.jlcons.eu';
    const [filter] = appConfig({ config: {} }).android.intentFilters;

    expect(filter.autoVerify).toBe(true);
    expect(new Set(filter.data.map((data) => data.host))).toEqual(new Set(['summitsync.jlcons.eu']));
    expect(filter.data.flatMap((data) => (data.pathPrefix ? [data.pathPrefix] : []))).toEqual(APP_LINK_PATH_PREFIXES);
    expect(filter.data.flatMap((data) => (data.path ? [data.path] : []))).toEqual(APP_LINK_PATHS);
  });

  it('are left out of local http builds', () => {
    process.env.EXPO_PUBLIC_API_URL = 'http://192.168.1.20';

    expect(appConfig({ config: {} }).android.intentFilters).toEqual([]);
  });
});

describe('appPathFor', () => {
  const site = 'https://summitsync.jlcons.eu';

  it('opens the same route as the website where the paths agree', () => {
    expect(appPathFor(`${site}/invitations/abc123`)).toBe('/invitations/abc123');
    expect(appPathFor(`${site}/groups/peak-baggers`)).toBe('/groups/peak-baggers');
    expect(appPathFor(`${site}/events/42`)).toBe('/events/42');
    expect(appPathFor(`${site}/events/42/edit`)).toBe('/events/42/edit');
    expect(appPathFor(`${site}/search?q=hike`)).toBe('/search?q=hike');
  });

  it('rewrites the website-only paths', () => {
    expect(appPathFor(`${site}/dashboard`)).toBe('/');
    expect(appPathFor(`${site}/groups`)).toBe('/');
    expect(appPathFor(`${site}/groups/peak-baggers/events/create`)).toBe('/groups/peak-baggers/events/new');
    expect(appPathFor(`${site}/events/42/calendar.ics`)).toBe('/events/42');
  });

  it('leaves app paths and custom-scheme links alone', () => {
    expect(appPathFor('/events/42')).toBe('/events/42');
    expect(appPathFor('summitsync://invitations/abc')).toBe('summitsync://invitations/abc');
    expect(appPathFor('summitsync://')).toBe('summitsync://');
  });
});
