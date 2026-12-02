/**
 * Extends app.json. Decided at build time:
 * - A local test build (scripts/build-apk.sh) talks to the backend on this machine over plain http, which Android
 *   blocks in release builds unless cleartext traffic is allowed. A real release never sets APP_ALLOW_CLEARTEXT, so
 *   it keeps Android's default (https only).
 * - Release builds are signed with the app's own key when the build passes it in (SUMMITSYNC_KEYSTORE, see
 *   plugins/with-release-signing.js); otherwise with the debug key.
 * - Android app links: a build against an https backend opens that site's group, event, invitation and search links
 *   in the app. Android verifies them against the site's /.well-known/assetlinks.json, which must list this build's
 *   signing key (MOBILE_ANDROID_SHA256 on the server). The paths are src/lib/app-links.ts's.
 */
const APP_LINK_PATH_PREFIXES = ['/invitations/', '/groups/', '/events/'];
const APP_LINK_PATHS = ['/search', '/dashboard'];

function appLinkFilters() {
  const apiUrl = process.env.EXPO_PUBLIC_API_URL ?? '';

  if (!apiUrl.startsWith('https://')) {
    return [];
  }

  const host = new URL(apiUrl).host;

  return [
    {
      action: 'VIEW',
      autoVerify: true,
      category: ['BROWSABLE', 'DEFAULT'],
      data: [
        ...APP_LINK_PATH_PREFIXES.map((pathPrefix) => ({ scheme: 'https', host, pathPrefix })),
        ...APP_LINK_PATHS.map((path) => ({ scheme: 'https', host, path })),
      ],
    },
  ];
}

module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    // Every build gets a higher version code (scripts/build-apk.sh passes the commit count), so a newer APK is
    // recognisable as newer and installs as an update.
    ...(process.env.APP_VERSION_CODE ? { versionCode: Number(process.env.APP_VERSION_CODE) } : {}),
    intentFilters: [...(config.android?.intentFilters ?? []), ...appLinkFilters()],
  },
  plugins: [
    ...(config.plugins ?? []),
    ...(process.env.APP_ALLOW_CLEARTEXT === '1' ? [['expo-build-properties', { android: { usesCleartextTraffic: true } }]] : []),
    ...(process.env.SUMMITSYNC_KEYSTORE ? ['./plugins/with-release-signing'] : []),
  ],
});
