#!/bin/bash
# Builds both apps and, with "publish", puts them on GitHub, where installed copies find them.
#   apps/release.sh            build only
#   apps/release.sh publish    build and release the version in version.txt
# The keys in ~/.cineflex-signing prove that an update is ours. They must never be committed, and
# without them installed apps can't be updated any more.
set -euo pipefail
cd "$(dirname "$0")"
export VERSION=${VERSION:-$(cat version.txt)}
keys=${CINEFLEX_KEYS:-$HOME/.cineflex-signing}
base=${DOWNLOADS:-https://github.com/saucynandhu/cineflex/releases/download/app-v$VERSION}

mkdir -p build
./mac/build.sh & mac=$!
./android/build.sh
wait $mac

hash() { shasum -a 256 "$1" | cut -d' ' -f1; }
mac_hash=$(hash build/Cineflex-mac.zip)
signature=$(build/mac/sign sign "$keys/mac-update.key" "mac:$VERSION:$mac_hash")
IFS=. read -r major minor patch <<< "$VERSION"
cat > build/latest.json <<JSON
{
  "version": "$VERSION",
  "mac": { "url": "$base/Cineflex-mac.zip", "sha256": "$mac_hash", "signature": "$signature" },
  "android": { "url": "$base/Cineflex.apk", "sha256": "$(hash build/Cineflex.apk)", "code": $((major * 10000 + minor * 100 + patch)) }
}
JSON

if [ "${1:-}" = publish ]; then
  gh release create "app-v$VERSION" build/Cineflex-mac.zip build/Cineflex.apk build/latest.json \
    --repo saucynandhu/cineflex --target main --latest --title "Cineflex app $VERSION" --notes "${NOTES:-Cineflex for Mac and Android.}"
fi
