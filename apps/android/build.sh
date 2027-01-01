#!/bin/bash
# Builds apps/build/Cineflex.apk with the Android SDK's own tools; no Gradle or Android Studio project.
set -euo pipefail
cd "$(dirname "$0")"
version=${VERSION:-$(cat ../version.txt)}
keys=${CINEFLEX_KEYS:-$HOME/.cineflex-signing}
sdk=${ANDROID_HOME:-$HOME/Library/Android/sdk}
tools=$(ls -d "$sdk"/build-tools/* | sort -V | tail -1)
platform=$(ls -d "$sdk"/platforms/android-3[6-9]* | sort -V | tail -1)/android.jar
out=../build/android
IFS=. read -r major minor patch <<< "$version"
code=$((major * 10000 + minor * 100 + patch))
rm -rf "$out" && mkdir -p "$out"/{gen/com/cineflex/app,classes,assets}

cat > "$out/gen/com/cineflex/app/BuildInfo.java" <<JAVA
package com.cineflex.app;
final class BuildInfo {
    static final String VERSION = "$version";
    static final int CODE = $code;
    static final String SITE = "${CINEFLEX_SITE:-https://netflixdupe.vercel.app/}";
    static final String UPDATES = "${CINEFLEX_UPDATES:-https://github.com/saucynandhu/cineflex/releases/latest/download/latest.json}";
    static final boolean DEBUG = ${DEBUG:-false};
}
JAVA
cp ../../public/app/rules.json "$out/assets/"

# Test builds may also talk to a server on this computer, which has no https
cp AndroidManifest.xml "$out/"
if [ "${DEBUG:-false}" = true ]; then sed -i '' 's/<application/<application android:usesCleartextTraffic="true"/' "$out/AndroidManifest.xml"; fi

"$tools/aapt2" compile --dir res -o "$out/res.zip"
"$tools/aapt2" link "$out/res.zip" -I "$platform" --manifest "$out/AndroidManifest.xml" --java "$out/gen" -A "$out/assets" \
  --min-sdk-version 26 --target-sdk-version 36 --version-code "$code" --version-name "$version" \
  -o "$out/app.apk"
find src "$out/gen" -name '*.java' > "$out/sources.txt"
javac --release 17 -Xlint:-options -nowarn -classpath "$platform" -d "$out/classes" @"$out/sources.txt"
"$tools/d8" --release --lib "$platform" --min-api 26 --output "$out" $(find "$out/classes" -name '*.class')
(cd "$out" && zip -q app.apk classes.dex)
"$tools/zipalign" -f 4 "$out/app.apk" "$out/aligned.apk"
"$tools/apksigner" sign --ks "$keys/android.p12" --ks-pass "file:$keys/android.password" --out ../build/Cineflex.apk "$out/aligned.apk"
rm -f ../build/Cineflex.apk.idsig
echo "Built Cineflex $version ($code) for Android"
