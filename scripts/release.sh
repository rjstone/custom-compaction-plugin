#!/usr/bin/env bash
# Turns the working tree into release X.Y.Z: sets the version in plugin.config.json, rebuilds the
# generated files and regenerates CHANGELOG.md. It commits nothing.
# By hand: run it, commit everything as "chore(release): vX.Y.Z" and push main; the release
# workflow tags and publishes. A manual run of that workflow runs this script itself.
# Usage: bash scripts/release.sh X.Y.Z
set -euo pipefail
version="${1:?usage: bash scripts/release.sh X.Y.Z}"
if ! [[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "not a version (X.Y.Z): $version" >&2
  exit 2
fi
cd "$(dirname "$0")/.."
# shellcheck disable=SC2016  # the backticks and $1 below are JavaScript, not shell
node -e '
  const fs = require("node:fs");
  const [file, version] = process.argv.slice(1);
  const text = fs.readFileSync(file, "utf8").replace(/("version"\s*:\s*")[^"]*(")/, `$1${version}$2`);
  if (JSON.parse(text).version !== version) {
    console.error(`could not set "version" in ${file}`);
    process.exit(1);
  }
  fs.writeFileSync(file, text);
' plugin.config.json "$version"
node scripts/build.ts
npx -y git-cliff@2.14.2 --tag "v$version" -o CHANGELOG.md
