@AGENTS.md

# Claude Code notes

- This plugin is a Claude Code **mod** (function-hook plugin): `hooks/hooks.json` names one
  TypeScript module exporting `register(on, options)`. The API reference is the bundled
  `plugin-authoring` skill: load it (Skill tool or `/plugin-authoring`) and read its
  `reference.md` and `types/claude-code.d.ts` (search for `'session.compact'`,
  `SessionCompactInput`, `SessionMessage`, `ModelCompleteRequest`). Once the mod is loaded, the
  engine also writes editor types to `.claude-plugin/types/` (git-ignored).
- Before committing, run these and keep them clean:
  - `bash scripts/ci.sh` (generator tests, generated files up to date, typecheck)
  - `claude plugin validate .` and `claude plugin validate . --profile directory`
  - `claude plugin test .` (the mod's unit tests in `tests/`; a test's hooks stand in for the
    engine, and a stand-in for a `$` call answers `{ value }`)
- Try a change in a session with `claude --plugin-dir .`.
- Cloud sessions can't push tags, and don't need to: push the release commit and the release
  workflow tags it (AGENTS.md, "Commits, versions and releases").
