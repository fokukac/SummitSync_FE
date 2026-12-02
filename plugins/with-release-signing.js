/**
 * Signs release builds with the app's own key instead of the debug key, when SUMMITSYNC_KEYSTORE and
 * SUMMITSYNC_KEYSTORE_PASSWORD_FILE are set (scripts/build-apk.sh sets them when the key exists; the key is made by
 * scripts/android-release-key.sh). Gradle reads both at build time, so no password is written into the generated
 * android/ project. Without them the release build keeps the debug key.
 */
const { withAppBuildGradle } = require('expo/config-plugins');

const SIGNING_CONFIG = `
        release {
            storeFile file(System.getenv('SUMMITSYNC_KEYSTORE'))
            storePassword new File(System.getenv('SUMMITSYNC_KEYSTORE_PASSWORD_FILE')).text.trim()
            keyAlias 'summitsync'
            keyPassword new File(System.getenv('SUMMITSYNC_KEYSTORE_PASSWORD_FILE')).text.trim()
        }`;

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (config) => {
    let gradle = config.modResults.contents;

    // Add the release signing config next to the debug one, then point the release build type at it.
    const debugConfig = /(signingConfigs \{\s*debug \{[^}]*\})/;
    const releaseUsesDebug = /(release \{[^}]*?)signingConfig signingConfigs\.debug/;

    if (!debugConfig.test(gradle) || !releaseUsesDebug.test(gradle)) {
      throw new Error('with-release-signing: android/app/build.gradle no longer has the expected signing blocks.');
    }

    gradle = gradle.replace(debugConfig, `$1${SIGNING_CONFIG}`);
    gradle = gradle.replace(releaseUsesDebug, '$1signingConfig signingConfigs.release');
    config.modResults.contents = gradle;

    return config;
  });
};
