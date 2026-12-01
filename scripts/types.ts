// Shape of plugin.config.json, the single source of every generated manifest.
// Erasable TypeScript only (no enum, namespace or parameter properties): Node runs it directly.

export const HARNESSES = [
  'agentPlugins', // root plugin.json + mcp.json (Codex, Copilot, VS Code, Cursor, Kiro, Qwen, Hermes, Devin)
  'claude', // .claude-plugin/plugin.json + marketplace.json, .mcp.json
  'cursor', // .cursor-plugin/plugin.json
  'antigravity', // .antigravity-plugin/plugin.json + mcp_config.json
  'gemini', // gemini-extension.json
  'copilotExtras', // com.github.copilot/agents/*.agent.md
  'opencodeCatalog', // skills/index.json
  'opencode', // package.json "main" -> .opencode/plugins/<name>.js
  'pi', // package.json "pi" key + "pi-package" keyword
  'kimi', // .kimi-plugin/plugin.json
  'muse', // .muse-plugin/plugin.json + marketplace.json
] as const;

export type Harness = (typeof HARNESSES)[number];

export interface Author {
  name: string;
  email?: string;
  url?: string;
}

// The shared CI the generated workflow callers point at (a copy of rjstone/plugin-marketplace's ci/).
export interface CiConfig {
  repo: string; // owner/repo that holds the reusable plugin-*.yml workflows
  ref: string; // branch or tag of that repo
  templateRepo?: string; // owner/repo for the drift report; omitted = no drift report
  fetchDepth?: number; // check.yml fetch-depth input (0 = full history); omitted = the shared default
  notifyMarketplace?: boolean; // write the notify-marketplace.yml caller
  pluginTests?: boolean; // check.yml plugin-tests input (claude plugin test); omitted or false = off
}

export interface Config {
  name: string;
  displayName: string;
  version: string;
  description: string;
  shortDescription: string;
  author: Author;
  homepage?: string;
  repository?: string;
  license: string;
  keywords: string[];
  icon: string;
  category: string;
  harnesses: Record<Harness, boolean>;
  ci: CiConfig;
  // Per-harness extras, merged (deeply) into that harness's manifest only.
  agentPlugins?: Record<string, unknown>;
  codex?: Record<string, unknown>; // merged into plugin.json extensions["com.openai"]
  claude?: Record<string, unknown>;
  claudeMarketplace?: Record<string, unknown>;
  cursor?: Record<string, unknown>;
  antigravity?: Record<string, unknown>;
  gemini?: Record<string, unknown>;
  kimi?: Record<string, unknown>;
  muse?: Record<string, unknown>;
  packageJson?: Record<string, unknown>;
  // cliff.toml extras: rewrite a commit message before parsing (for example, give a
  // squash merge that kept GitHub's "Merge pull request" title its conventional title).
  changelog?: { commitPreprocessors?: { pattern: string; replace: string }[] };
}

// mcp/servers.json: one neutral list; {root} and {data} become each harness's variables.
export interface StdioServer {
  type: 'stdio';
  command: string;
  args?: string[];
  env?: Record<string, string>;
  cwd?: string;
}

export interface HttpServer {
  type: 'http';
  url: string;
  headers?: Record<string, string>;
}

export type McpServer = StdioServer | HttpServer;

export interface McpSource {
  servers: Record<string, McpServer>;
}

// The name every harness accepts: Agent Plugins allows periods, Antigravity doesn't; Claude
// reserves some prefixes. Naming rule: a repository named "<x>-plugin" holds a plugin named
// "<x>", and every manifest carries "<x>"; only Gemini's manifest carries the repository name
// (Gemini and Qwen expect the extension name to match the repository). Any other repository
// name puts no rule on the name.
export const NAME_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const RESERVED_PREFIXES = ['claude-', 'anthropic-', 'cc-plugin-'];

export function nameProblem(name: unknown): string | undefined {
  if (typeof name !== 'string' || name.length === 0) return 'must be a non-empty string';
  if (name.length > 64) return 'must be at most 64 characters';
  if (!NAME_RE.test(name)) return 'must be lowercase letters, digits and single hyphens';
  if (name === 'claude' || RESERVED_PREFIXES.some((p) => name.startsWith(p))) {
    return `must not be "claude" or start with ${RESERVED_PREFIXES.join(', ')} (Claude reserves them)`;
  }
  return undefined;
}

// The last path segment of a repository URL, without a trailing "/" or ".git"; undefined if none.
export function repoNameOf(repository: unknown): string | undefined {
  if (typeof repository !== 'string') return undefined;
  let path: string;
  try {
    path = new URL(repository).pathname;
  } catch {
    return undefined;
  }
  const last = path.replace(/\/+$/, '').replace(/\.git$/, '').split('/').pop();
  return last ? last : undefined;
}

const SEMVER_RE = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

// Returns a list of problems; empty means the config is usable.
export function validateConfig(raw: unknown): string[] {
  const errors: string[] = [];
  if (!isObject(raw)) return ['plugin.config.json must be a JSON object'];
  const c = raw;
  const p = nameProblem(c.name);
  if (p) errors.push(`name ${p}`);
  const str = (key: string, max?: number) => {
    const v = c[key];
    if (typeof v !== 'string' || v.trim() === '') errors.push(`${key} must be a non-empty string`);
    else if (max !== undefined && v.length > max) errors.push(`${key} must be at most ${max} characters`);
  };
  str('displayName', 30); // Codex interface.displayName limit
  str('shortDescription', 30); // Codex interface.shortDescription limit
  str('description', 1024); // Copilot legacy limit; the smallest
  str('license');
  str('icon');
  str('category');
  if (typeof c.version !== 'string' || !SEMVER_RE.test(c.version)) errors.push('version must be semver X.Y.Z');
  if (!isObject(c.author) || typeof c.author.name !== 'string' || c.author.name === '') {
    errors.push('author.name is required');
  }
  if (!Array.isArray(c.keywords) || c.keywords.some((k) => typeof k !== 'string')) {
    errors.push('keywords must be an array of strings');
  }
  for (const key of ['homepage', 'repository']) {
    const v = c[key];
    if (v !== undefined && (typeof v !== 'string' || !v.startsWith('https://'))) {
      errors.push(`${key} must be an https:// URL`);
    }
  }
  const repo = repoNameOf(c.repository);
  if (repo && repo.endsWith('-plugin') && repo.length > '-plugin'.length && typeof c.name === 'string') {
    const short = repo.slice(0, -'-plugin'.length);
    if (c.name !== short) {
      errors.push(`name must be "${short}": the repository is "${repo}", and a plugin is named after its repository without "-plugin"`);
    }
  }
  if (typeof c.icon === 'string' && (c.icon.startsWith('/') || c.icon.includes('..'))) {
    errors.push('icon must be a path inside the repo');
  }
  if (c.changelog !== undefined) {
    const pre = isObject(c.changelog) ? c.changelog.commitPreprocessors : 'bad';
    if (pre !== undefined && (!Array.isArray(pre) || pre.some((p) => !isObject(p)
      || typeof p.pattern !== 'string' || typeof p.replace !== 'string'))) {
      errors.push('changelog.commitPreprocessors must be a list of {pattern, replace} strings');
    }
  }
  if (c.ci === undefined) errors.push('ci is required: {repo, ref, templateRepo?, fetchDepth?, notifyMarketplace?, pluginTests?}');
  else if (!isObject(c.ci)) errors.push('ci must be an object');
  else {
    const OWNER_REPO = /^[\w.-]+\/[\w.-]+$/;
    if (typeof c.ci.repo !== 'string' || !OWNER_REPO.test(c.ci.repo)) errors.push('ci.repo must be owner/repo');
    if (typeof c.ci.ref !== 'string' || !/^[\w./-]+$/.test(c.ci.ref)) errors.push('ci.ref must be a non-empty branch or tag name ([\\w./-]+)');
    if (c.ci.templateRepo !== undefined && (typeof c.ci.templateRepo !== 'string' || !OWNER_REPO.test(c.ci.templateRepo))) {
      errors.push('ci.templateRepo must be owner/repo');
    }
    if (c.ci.fetchDepth !== undefined && (typeof c.ci.fetchDepth !== 'number' || !Number.isInteger(c.ci.fetchDepth) || c.ci.fetchDepth < 0)) {
      errors.push('ci.fetchDepth must be a non-negative integer');
    }
    if (c.ci.notifyMarketplace !== undefined && typeof c.ci.notifyMarketplace !== 'boolean') {
      errors.push('ci.notifyMarketplace must be true or false');
    }
    if (c.ci.pluginTests !== undefined && typeof c.ci.pluginTests !== 'boolean') {
      errors.push('ci.pluginTests must be true or false');
    }
  }
  if (!isObject(c.harnesses)) {
    errors.push('harnesses must be an object');
  } else {
    for (const h of HARNESSES) {
      if (typeof c.harnesses[h] !== 'boolean') errors.push(`harnesses.${h} must be true or false`);
    }
    for (const k of Object.keys(c.harnesses)) {
      if (!(HARNESSES as readonly string[]).includes(k)) errors.push(`harnesses.${k} is not a known harness`);
    }
  }
  return errors;
}
