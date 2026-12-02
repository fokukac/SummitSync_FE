#!/usr/bin/env bash
# Publishes a built APK as the download offered to signed-in users at https://<site>/android.
#
#   scripts/publish-apk.sh [apk]          (default: dist/summitsync-test.apk)
#
# Only release-signed APKs built against the https site belong there (scripts/build-apk.sh https://...); the script
# refuses debug-signed ones. The file is streamed over SSH into the backend's `php artisan android:publish`, which
# checks it and swaps it in. Version name and code are read from the APK itself.
#
# Where it goes: PUBLISH_SSH (SSH host, default "jlcons") and PUBLISH_DIR (the site's compose directory on that
# server, default /srv/sites/summitsync).
set -euo pipefail

cd "$(dirname "$0")/.."

APK="${1:-dist/summitsync-test.apk}"
PUBLISH_SSH="${PUBLISH_SSH:-jlcons}"
PUBLISH_DIR="${PUBLISH_DIR:-/srv/sites/summitsync}"
BUILD_TOOLS="$(ls -d "${ANDROID_HOME:-$HOME/Android/Sdk}"/build-tools/*/ | sort -V | tail -1)"

if [ ! -f "$APK" ]; then
  echo "No APK at $APK; build one with scripts/build-apk.sh https://<site>." >&2
  exit 1
fi

# The debug key is Expo's shared key: never hand such a build to other people.
if "${BUILD_TOOLS}apksigner" verify --print-certs "$APK" | grep -q "CN=Android Debug"; then
  echo "$APK is signed with the debug key; build it with the release key first (scripts/android-release-key.sh)." >&2
  exit 1
fi

# sed reads all of aapt's output (head would close the pipe early, and pipefail would then stop the script).
BADGING="$("${BUILD_TOOLS}aapt" dump badging "$APK" | sed -n '1p')"
VERSION_NAME="$(sed -n "s/.*versionName='\([^']*\)'.*/\1/p" <<<"$BADGING")"
VERSION_CODE="$(sed -n "s/.*versionCode='\([0-9]*\)'.*/\1/p" <<<"$BADGING")"

echo "Publishing $APK: version $VERSION_NAME ($VERSION_CODE), $(du -h "$APK" | cut -f1) to $PUBLISH_SSH:$PUBLISH_DIR"

ssh "$PUBLISH_SSH" "cd '$PUBLISH_DIR' && docker compose -f compose.prod.yaml --env-file .env.production exec -T app php artisan android:publish --version-name='$VERSION_NAME' --version-code='$VERSION_CODE'" <"$APK"
