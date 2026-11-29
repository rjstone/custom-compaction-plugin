# AGENTS.md

Instructions for coding agents working in this repository (any harness).

## What this repo is

Customizable conversation compaction for agent harnesses. One folder per harness at the top
level (`claude-code/` today); each harness folder holds its plugins. Harness-neutral findings go
in `docs/`, tooling in `tools/`.

## Layout rules

- A new harness gets its own top-level folder (`codex/`, `opencode/`, ...), with its own plugin
  folders and README. Don't mix harnesses in one plugin folder.
- Shared code (prompt template, transcript renderer) only moves to a shared folder once a second
  harness actually needs it.
- Every plugin listed in `.claude-plugin/marketplace.json` uses a relative `source` under its
  harness folder.
- **Shared icon:** `assets/icon.png` (square PNG, 512-2048 px, under 2 MB; no SVG or WebP) is the one to
  edit. Each plugin folder carries an identical copy (for Claude Code: `.claude-plugin/icon.png`, found there
  with no `"icon"` key in `plugin.json`: the claude.ai marketplace sync warns about that key as unknown), because an install only fetches the plugin folder. After changing the icon,
  copy it to every plugin folder; `scripts/ci.sh` (run by CI) fails if a copy differs.
- Keep docs in sync: a behaviour change updates the plugin README, and a new finding or test
  result goes in `docs/` with the date and the harness version tested.

## Privacy

This repository is public. Never commit:
- generated question files, run folders, saved summaries or session transcripts from
  `tools/live-test/` (they quote the private notes the tests run on; `runs/` is git-ignored);
- secrets of any kind: API keys, tokens. Endpoint keys are read from a named environment
  variable at runtime, never stored in options or files;
- paths or names from private repositories or machines.

## Versioning, commits and releases

- **Conventional commits** (from 2026-11-27): `feat:`, `fix:`, `docs:`, `refactor:`, `perf:`,
  `test:`, `chore:`/`ci:`/`build:`, with an optional scope (`feat(claude-code): ...`) and `!` or a
  `BREAKING CHANGE:` footer for breaking changes. git-cliff groups the changelog by these
  (`cliff.toml`). Older commits (`custom-compaction X.Y.Z: ...`) are listed under "Changes".
- Bump the plugin's `version` in its manifest for each behaviour change, and say in the commit
  body what changed and how it was tested (unit tests, live test).
- Don't commit generated editor types (`.claude-plugin/types/`, git-ignored).
- **`CHANGELOG.md` is generated**: never edit it by hand. Regenerate with
  `npx git-cliff@2.14.2 -o CHANGELOG.md`.

Releasing `vX.Y.Z`, either way:

- **From a clone** (people and agents; no tag to push):
  1. `bash scripts/release.sh X.Y.Z`: sets `version` in `claude-code/custom-compaction/.claude-plugin/plugin.json` and
     regenerates `CHANGELOG.md`.
  2. Commit both as `chore(release): vX.Y.Z` and push `main`, with that commit as the newest one
     of the push.
- **From GitHub**: Actions > release > Run workflow, with `bump` (patch, minor or major) or an
  exact `version`. The workflow runs `scripts/release.sh` and pushes the release commit itself.

`.github/workflows/release.yml` then does the rest: it checks the release commit (the version in
its message equals the manifest's and is above the newest tag; `CHANGELOG.md` has a section for
it), tags it `vX.Y.Z`, publishes a GitHub Release with git-cliff's notes and starts
`rjstone/plugin-marketplace`'s update workflow, which points the `custom-compaction@rjstone` entry at the
new tag (otherwise its daily run does). The marketplace step needs the variable
`MARKETPLACE_APP_CLIENT_ID` and the secret `MARKETPLACE_APP_PRIVATE_KEY` in this repo's Actions
settings. A pushed commit that isn't a release commit shows the workflow as skipped. A `vX.Y.Z`
tag pushed by hand is still published. `notify-marketplace.yml` reports a tag to the marketplace
again, by hand. `rjstone/plugin-ci`'s README has the details.

Tags must be `vX.Y.Z` (the marketplace ignores other forms, including `claude plugin tag`'s
`name--vX.Y.Z`).

## CI

`.github/workflows/` holds three thin callers of the reusable workflows in
[rjstone/plugin-ci](https://github.com/rjstone/plugin-ci) (`check`, `release`,
`notify-marketplace`); its README documents the inputs. `check` runs `bash scripts/ci.sh` (this
repo's own check: every plugin `icon.png` equals `assets/icon.png`), then `claude plugin
validate` in both profiles and `claude plugin test claude-code/custom-compaction`. Don't add
`claude plugin validate` or `claude plugin test` to `scripts/ci.sh`: the shared workflow runs
them. On pushes to `main` it also renders the README badges onto the orphan `badges` branch.

## Live tests

`tools/live-test/` drives headless sessions; see its README. Live tests cost model tokens: use a
small model for the session, and stop runs once the question at hand is answered.
