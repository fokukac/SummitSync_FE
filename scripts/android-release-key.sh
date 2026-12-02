#!/usr/bin/env bash
# Creates the app's Android release signing key, once. Run it yourself (it asks for the password):
#
#   scripts/android-release-key.sh
#
# The key and its password stay OUTSIDE the repos, in ~/.config/summitsync (override with SUMMITSYNC_KEY_DIR):
#   android-release.jks        the keystore (PKCS12, alias "summitsync", RSA 4096, valid ~27 years)
#   android-release.password   the password only, readable by you alone
# scripts/build-apk.sh signs with it whenever both files exist.
#
# BACK BOTH UP (password manager plus an offline copy). Without this key no installed copy of the app can ever be
# updated: people would have to uninstall it and lose their data. For Google Play it becomes the "upload key".
set -euo pipefail

KEY_DIR="${SUMMITSYNC_KEY_DIR:-$HOME/.config/summitsync}"
KEYSTORE="$KEY_DIR/android-release.jks"
PASSWORD_FILE="$KEY_DIR/android-release.password"
ALIAS="summitsync"

if [ -e "$KEYSTORE" ]; then
  echo "A release key already exists at $KEYSTORE; refusing to replace it." >&2
  echo "Fingerprints:" >&2
  keytool -list -v -keystore "$KEYSTORE" -alias "$ALIAS" -storepass:file "$PASSWORD_FILE" | grep -E 'SHA(1|256):'
  exit 1
fi

if [ ! -t 0 ]; then
  echo "This asks for a password, so run it in a terminal window (not through a tool that cannot type into it)." >&2
  exit 1
fi

umask 077
mkdir -p "$KEY_DIR"
chmod 700 "$KEY_DIR"

read -rsp "New keystore password (at least 12 characters): " password
echo
read -rsp "Repeat it: " repeat
echo

if [ "$password" != "$repeat" ]; then
  echo "The two passwords differ; nothing was created." >&2
  exit 1
fi

if [ "${#password}" -lt 12 ]; then
  echo "Use at least 12 characters; nothing was created." >&2
  exit 1
fi

printf '%s' "$password" > "$PASSWORD_FILE"
unset password repeat

# PKCS12 keystores use one password for the store and the key.
keytool -genkeypair -keystore "$KEYSTORE" -storetype PKCS12 -alias "$ALIAS" \
  -keyalg RSA -keysize 4096 -validity 10000 -dname "CN=SummitSync" \
  -storepass:file "$PASSWORD_FILE" -keypass:file "$PASSWORD_FILE" >/dev/null

echo "Created $KEYSTORE"
echo "Fingerprints (public; Google sign-in needs the SHA1, app links the SHA256):"
keytool -list -v -keystore "$KEYSTORE" -alias "$ALIAS" -storepass:file "$PASSWORD_FILE" | grep -E 'SHA(1|256):'
echo
echo "Now save the password in your password manager and back up $KEYSTORE."
