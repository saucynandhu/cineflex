#!/bin/bash
# Builds apps/build/Cineflex-mac.zip for Apple and Intel Macs. Needs only Apple's command line tools.
set -euo pipefail
cd "$(dirname "$0")"
version=${VERSION:-$(cat ../version.txt)}
keys=${CINEFLEX_KEYS:-$HOME/.cineflex-signing}
out=../build/mac
app=$out/Cineflex.app
rm -rf "$out" && mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources" "$out/icon.iconset"

swiftc sign.swift -o "$out/sign"
public_key=$("$out/sign" public "$keys/mac-update.key")

# Both at once
swiftc -O -swift-version 5 -target arm64-apple-macos13.3 main.swift -o "$out/arm64" & first=$!
swiftc -O -swift-version 5 -target x86_64-apple-macos13.3 main.swift -o "$out/x86_64"
wait $first
lipo -create "$out/arm64" "$out/x86_64" -output "$app/Contents/MacOS/Cineflex"

sed -e "s|VERSION|$version|g" -e "s|UPDATE_KEY|$public_key|" Info.plist > "$app/Contents/Info.plist"
cp ../../public/app/rules.json "$app/Contents/Resources/"
for size in 16 32 128 256; do
  sips -z $size $size icon.png --out "$out/icon.iconset/icon_${size}x$size.png" >/dev/null
  sips -z $((size * 2)) $((size * 2)) icon.png --out "$out/icon.iconset/icon_${size}x$size@2x.png" >/dev/null
done
iconutil -c icns "$out/icon.iconset" -o "$app/Contents/Resources/AppIcon.icns"

codesign --force --sign - "$app"
rm -f ../build/Cineflex-mac.zip
ditto -ck --keepParent "$app" ../build/Cineflex-mac.zip
echo "Built Cineflex $version for Mac"
