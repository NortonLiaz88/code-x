#!/usr/bin/env bash
# Makes a new Google Play upload key and gives it to the release workflow.
#
#   tools/release/new_upload_key.sh [folder]     (default: ~/codex-upload-key)
#
# Needs keytool (it comes with Java), openssl and gh, logged in to GitHub.
# It writes three files in the folder, which must be outside this repository:
#   upload.keystore          the key: keep a backup outside GitHub
#   password.txt             its password: keep it with the backup
#   upload_certificate.pem   public: this one goes to the Play Console
# and sets the four ANDROID_UPLOAD_* secrets. It never prints the password.
set -euo pipefail

folder="${1:-$HOME/codex-upload-key}"
repo="NortonLiaz88/code-x"
key_alias="codex-upload"
here="$(cd "$(dirname "$0")/../.." && pwd)"

for tool in keytool openssl gh; do
  command -v "$tool" > /dev/null || { echo "Install $tool first."; exit 1; }
done
case "$(realpath -m "$folder")/" in
  "$here"/*) echo "Pick a folder outside the repository: this key is secret."; exit 1 ;;
esac
if [ -e "$folder/upload.keystore" ]; then
  echo "$folder already has a key. Nothing changed."
  exit 1
fi
gh secret list --repo "$repo" > /dev/null || { echo "Run 'gh auth login' first."; exit 1; }

umask 077
mkdir -p "$folder"
openssl rand -hex 24 > "$folder/password.txt"
# A PKCS12 keystore has one password for the store and the key.
keytool -genkeypair -keystore "$folder/upload.keystore" -storetype PKCS12 \
  -alias "$key_alias" -keyalg RSA -keysize 4096 -validity 10000 \
  -dname "CN=CodeX" -storepass:file "$folder/password.txt"
keytool -exportcert -rfc -keystore "$folder/upload.keystore" \
  -alias "$key_alias" -storepass:file "$folder/password.txt" \
  -file "$folder/upload_certificate.pem"

base64 < "$folder/upload.keystore" | tr -d '\n' | gh secret set ANDROID_UPLOAD_KEYSTORE_BASE64 --repo "$repo"
tr -d '\n' < "$folder/password.txt" | gh secret set ANDROID_UPLOAD_STORE_PASSWORD --repo "$repo"
tr -d '\n' < "$folder/password.txt" | gh secret set ANDROID_UPLOAD_KEY_PASSWORD --repo "$repo"
printf %s "$key_alias" | gh secret set ANDROID_UPLOAD_KEY_ALIAS --repo "$repo"

echo "Done. Back up $folder outside GitHub."
echo "Send $folder/upload_certificate.pem to Google:"
echo "Play Console > App signing > Request upload key reset."
