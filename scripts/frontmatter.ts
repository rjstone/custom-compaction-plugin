// A small reader for the YAML frontmatter of SKILL.md and agent files. It handles what those
// files use: `key: value`, quoted values, one nested level (`metadata:` + indented keys) and
// folded or literal block scalars (`>`, `>-`, `|`). Anything fancier is a reason to simplify the
// frontmatter, not to grow this parser.

export type Frontmatter = Record<string, string | Record<string, string>>;

export interface Parsed {
  data: Frontmatter;
  body: string;
}

function unquote(v: string): string {
  const t = v.trim();
  if (t.length >= 2 && ((t[0] === '"' && t.at(-1) === '"') || (t[0] === "'" && t.at(-1) === "'"))) {
    if (t[0] === '"') return JSON.parse(t) as string;
    return t.slice(1, -1).replaceAll("''", "'");
  }
  return t;
}

export function parseFrontmatter(text: string): Parsed | undefined {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/);
  if (lines[0]?.trim() !== '---') return undefined;
  const end = lines.findIndex((l, i) => i > 0 && l.trim() === '---');
  if (end < 0) return undefined;
  const data: Frontmatter = {};
  const head = lines.slice(1, end);
  let i = 0;
  while (i < head.length) {
    const line = head[i];
    if (line.trim() === '' || line.trimStart().startsWith('#')) { i++; continue; }
    const m = /^([A-Za-z0-9_.-]+):\s*(.*)$/.exec(line);
    if (!m) { i++; continue; }
    const [, key, rest] = m;
    i++;
    if (/^[>|]-?$/.test(rest)) {
      const block: string[] = [];
      while (i < head.length && (head[i].startsWith(' ') || head[i].trim() === '')) {
        block.push(head[i].trim());
        i++;
      }
      data[key] = rest.startsWith('>') ? block.filter(Boolean).join(' ') : block.join('\n').trim();
    } else if (rest === '') {
      const nested: Record<string, string> = {};
      while (i < head.length && (head[i].startsWith(' ') || head[i].trim() === '')) {
        const n = /^\s+([A-Za-z0-9_.-]+):\s*(.*)$/.exec(head[i]);
        if (n) nested[n[1]] = unquote(n[2]);
        i++;
      }
      data[key] = nested;
    } else {
      data[key] = unquote(rest);
    }
  }
  return { data, body: lines.slice(end + 1).join('\n') };
}
