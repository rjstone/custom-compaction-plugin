// Writes (or, with --check, verifies) every generated file. See AGENTS.md, "Generator".
//   node scripts/build.ts [--check] [--root <dir>]
// Exit codes: 0 ok, 1 stale files (--check) or content errors, 2 bad arguments.

import { resolve } from 'node:path';
import { diff, plan, write } from './generate.ts';

const args = process.argv.slice(2);
let check = false;
let root = resolve(import.meta.dirname, '..');
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--check') check = true;
  else if (args[i] === '--root' && args[i + 1]) root = resolve(args[++i]);
  else {
    console.error(`unknown argument: ${args[i]}\nusage: node scripts/build.ts [--check] [--root <dir>]`);
    process.exit(2);
  }
}

const p = plan(root);
for (const w of p.warnings) console.warn(`warning: ${w}`);
if (p.errors.length) {
  for (const e of p.errors) console.error(`error: ${e}`);
  process.exit(1);
}

if (check) {
  const d = diff(root, p);
  const lines = [
    ...d.missing.map((x) => `missing:  ${x}`),
    ...d.stale.map((x) => `stale:    ${x}`),
    ...d.leftover.map((x) => `leftover: ${x} (its harness is off or its input is gone)`),
  ];
  if (lines.length) {
    console.error(`${lines.join('\n')}\nRun: node scripts/build.ts`);
    process.exit(1);
  }
  console.log(`ok: ${p.files.size} generated files are up to date`);
} else {
  const d = write(root, p);
  const n = d.missing.length + d.stale.length;
  console.log(`wrote ${n} file(s), removed ${d.leftover.length}; ${p.files.size} generated files in total`);
}
