#!/usr/bin/env bash
# This repo's own checks. The shared check workflow (rjstone/plugin-ci) runs it in CI; run it
# by hand before committing. Claude Code validation is separate (see CLAUDE.md).
set -euo pipefail
cd "$(dirname "$0")/.."

# Plugin icons match assets/icon.png. assets/icon.png is the one to edit; each plugin folder
# carries a copy (an install only fetches the plugin folder, so plugin.json can't point outside it).
copies=$(find . -name icon.png -not -path './assets/*' -not -path './.git/*')
[ -n "$copies" ] || { echo "no plugin icon copies found"; exit 1; }
status=0
for f in $copies; do
  if cmp -s assets/icon.png "$f"; then echo "ok: $f"; else echo "::error file=$f::differs from assets/icon.png (copy it again)"; status=1; fi
done
exit $status
