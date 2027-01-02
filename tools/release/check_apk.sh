#!/usr/bin/env bash
# Looks inside a built APK and stops if it isn't what its flavor promises:
# the application id, the API's address, plain HTTP, the link scheme and the
# permissions. The workflows run it on every build they make.
#
#   tools/release/check_apk.sh <staging|beta|prod> <apk> [staging's API address]
set -euo pipefail

flavor=$1
apk=$2
production=https://api-codex.coffelabs.com.br
case "$flavor" in
  staging) id=com.river.codex.staging scheme=codex-staging http=true api=${3:?the API address of this build} ;;
  beta) id=com.river.codex.beta scheme=codex http=false api=$production ;;
  prod) id=com.river.codex scheme=codex http=false api=$production ;;
  *) echo "unknown flavor: $flavor"; exit 1 ;;
esac

aapt2=$(find "${ANDROID_HOME:?}/build-tools" -name aapt2 | sort -V | tail -n 1)
manifest=$("$aapt2" dump xmltree --file AndroidManifest.xml "$apk")
permissions=$("$aapt2" dump permissions "$apk")
code=$(mktemp)
trap 'rm -f "$code"' EXIT
unzip -p "$apk" 'classes*.dex' > "$code"

failed=0
check() {
  if "${@:2}"; then echo "ok: $1"; else echo "WRONG: $1"; failed=1; fi
}
is_id() { [[ $("$aapt2" dump packagename "$apk") == "$id" ]]; }
http_is() { grep -Eq "usesCleartextTraffic\(0x[0-9a-f]+\)=$http\$" <<< "$manifest"; }
in_code() { grep -aFq -- "$1" "$code"; }
only_scheme() {
  [[ $(grep -oE 'scheme\(0x01010027\)="codex[^"]*"' <<< "$manifest" | sort -u) == "scheme(0x01010027)=\"$scheme\"" ]]
}
no_ads() { ! grep -Eq 'AD_ID|ADSERVICES' <<< "$permissions"; }

check "application id $id" is_id
check "API $api" in_code "$api"
check "plain HTTP allowed: $http" http_is
check "links open with $scheme:// only" only_scheme
check "no advertising permission" no_ads
exit "$failed"
