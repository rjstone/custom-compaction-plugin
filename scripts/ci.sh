#!/usr/bin/env bash
# This repo's own checks. The shared check workflow (rjstone/plugin-marketplace) runs it in CI; run it
# by hand before committing. Claude Code validation is separate (see CLAUDE.md).
set -euo pipefail
cd "$(dirname "$0")/.."
npm test
node scripts/build.ts --check
npm run typecheck
