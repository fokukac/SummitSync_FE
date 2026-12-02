#!/usr/bin/env bash
# Builds an installable Android APK of the app, locally, for testing on a phone.
#
#   scripts/build-apk.sh [backend-host]
#   EXPO_PUBLIC_REVERB_KEY=... [EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=...] scripts/build-apk.sh https://summitsync.jlcons.eu
#
# With an https:// address the app talks to that deployed backend instead (no cleartext, socket on 443).
# The phone must reach the backend, so the app is built against this machine's address on the local network
# (autodetected, or pass it: scripts/build-apk.sh 192.168.1.20). Phone and computer need to be on the same Wi-Fi,
# and the backend (Sail) running. The build allows plain http to that address; a real release build does not.
# The APK is signed with the app's release key when it exists (made once by scripts/android-release-key.sh, kept in
# ~/.config/summitsync), otherwise with the debug key, which is fine only for your own phone. Switching between the
# two needs an uninstall on the phone first. Needs JDK 17 and the Android SDK (ANDROID_HOME).
# Output: dist/summitsync-test.apk
set -euo pipefail

cd "$(dirname "$0")/.."

TARGET="${1:-$(ip -4 route get 1.1.1.1 | sed -n 's/.* src \([0-9.]*\).*/\1/p')}"
BACKEND_DIR="${BACKEND_DIR:-$(cd ../be && pwd)}"
# Only the phone's architecture by default (much faster); ABIS="arm64-v8a,x86_64" also covers an emulator.
ABIS="${ABIS:-arm64-v8a}"

if [ -z "$TARGET" ]; then
  echo "Could not work out this machine's network address; pass it as the first argument." >&2
  exit 1
fi

export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/Sdk}"

if [[ "$TARGET" == https://* ]]; then
  # A deployed backend (scripts/build-apk.sh https://summitsync.jlcons.eu): https only, the socket on 443 through
  # the proxy. Its Reverb key and Google client id differ from the local .env, so they must be passed in.
  HOST="${TARGET#https://}"
  HOST="${HOST%%/*}"
  export EXPO_PUBLIC_API_URL="https://$HOST"
  export EXPO_PUBLIC_REVERB_HOST="$HOST"
  export EXPO_PUBLIC_REVERB_PORT="${EXPO_PUBLIC_REVERB_PORT:-443}"

  if [ -z "${EXPO_PUBLIC_REVERB_KEY:-}" ]; then
    echo "Set EXPO_PUBLIC_REVERB_KEY to the server's REVERB_APP_KEY for an https build." >&2
    exit 1
  fi
else
  HOST="$TARGET"
  export APP_ALLOW_CLEARTEXT=1
  export EXPO_PUBLIC_API_URL="http://$HOST"
  export EXPO_PUBLIC_REVERB_HOST="$HOST"
  export EXPO_PUBLIC_REVERB_PORT="${EXPO_PUBLIC_REVERB_PORT:-8080}"
  # The Reverb app key is public by design (the website ships it to every browser); the secret is never read.
  export EXPO_PUBLIC_REVERB_KEY="${EXPO_PUBLIC_REVERB_KEY:-$(sed -n 's/^REVERB_APP_KEY=//p' "$BACKEND_DIR/.env" | tr -d '"')}"
  # Google sign-in: the web OAuth client id (public by design; the secret is never read).
  export EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID="${EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID:-$(sed -n 's/^GOOGLE_CLIENT_ID=//p' "$BACKEND_DIR/.env" | tr -d '"')}"
fi

# Android version code: the commit count only grows, so each build is newer than the last (override to rebuild one).
export APP_VERSION_CODE="${APP_VERSION_CODE:-$(git rev-list --count HEAD)}"

KEY_DIR="${SUMMITSYNC_KEY_DIR:-$HOME/.config/summitsync}"

if [ -f "$KEY_DIR/android-release.jks" ] && [ -f "$KEY_DIR/android-release.password" ]; then
  # Read by Gradle at build time (plugins/with-release-signing.js); the password itself is never printed or copied.
  export SUMMITSYNC_KEYSTORE="$KEY_DIR/android-release.jks"
  export SUMMITSYNC_KEYSTORE_PASSWORD_FILE="$KEY_DIR/android-release.password"
  SIGNING="release key"
else
  SIGNING="DEBUG key (run scripts/android-release-key.sh to create the release key)"
fi

echo "Backend: $EXPO_PUBLIC_API_URL   Realtime: $HOST:$EXPO_PUBLIC_REVERB_PORT   ABIs: $ABIS   Signing: $SIGNING   Version code: $APP_VERSION_CODE"

# The native project is generated from app.json / app.config.js (it is git-ignored), so rebuild it fresh each time.
npx expo prebuild --platform android --clean --no-install

cd android
./gradlew assembleRelease -PreactNativeArchitectures="$ABIS" --no-daemon

cd ..
mkdir -p dist
cp android/app/build/outputs/apk/release/app-release.apk dist/summitsync-test.apk
echo
echo "Done: $(pwd)/dist/summitsync-test.apk ($(du -h dist/summitsync-test.apk | cut -f1))"
