import {randomUUID} from 'node:crypto';
import {lstatSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';

const start = '<!-- SYNTROFIC:START -->';
const end = '<!-- SYNTROFIC:END -->';
const skillHeader = `---
name: syntrofic-project
description: Build or review Vue interfaces using this project's installed Syntrofic UI components, templates, and design tokens.
---

`;
const agentPaths = ['AGENTS.md', 'CLAUDE.md', '.claude/CLAUDE.md', 'GEMINI.md'];
const skillPaths = ['.agents/skills/syntrofic-project/SKILL.md', '.claude/skills/syntrofic-project/SKILL.md'];

function readTarget(root, name) {
  const parts = name.split('/');
  let file = root;
  for (const [index, part] of parts.entries()) {
    file = join(file, part);
    const entry = lstatSync(file, {throwIfNoEntry: false});
    if (!entry) return null;
    if (!(index === parts.length - 1 ? entry.isFile() : entry.isDirectory())) {
      throw new Error(`${name}: expected a regular project file`);
    }
  }
  return readFileSync(file, 'utf8');
}

function splitBlock(source, name) {
  if (source === null) return null;
  const starts = [...source.matchAll(/^<!-- SYNTROFIC:START -->\r?$/gm)];
  const ends = [...source.matchAll(/^<!-- SYNTROFIC:END -->\r?$/gm)];
  if (!starts.length && !ends.length) return null;
  if (starts.length !== 1 || ends.length !== 1 || starts[0].index >= ends[0].index) {
    throw new Error(`${name}: expected one complete Syntrofic guidance block`);
  }
  const from = starts[0].index;
  const to = ends[0].index + end.length;
  return {before: source.slice(0, from), after: source.slice(to)};
}

function guide(core, cli, runner) {
  return [
    '## Syntrofic UI for Vue',
    '',
    `Project reference: @syntrofic/core ${core} · @syntrofic/cli ${cli}.`,
    '',
    'Before editing UI, read the project instructions and nearby pages. Reuse local wrappers and installed Syntrofic components.',
    '',
    `- Run \`${runner} search "<task>"\` to find components and page templates.`,
    `- Run \`${runner} component <Name>\` before choosing imports, props, events, or slots. Use \`--detail full\` for more detail.`,
    `- Read \`${runner} docs principles\`, \`${runner} docs tokens\`, and \`${runner} docs theme\` when choosing layout, styles, or themes.`,
    `- Run \`${runner} template --list\` and \`${runner} template <slug>\` for Vue reference implementations.`,
    '- Use the project theme and its named tokens. Follow local conventions for accessibility, loading, empty, and error states.',
    `- Run \`${runner} doctor\` and the project’s type check, tests, and build before handing off UI changes.`,
    '',
    `After upgrading Syntrofic packages, refresh this guidance with \`${runner} upgrade --apply\`.`,
  ].join('\n');
}

function replaceBlock(source, existing, body, prefix = '') {
  if (body === null) {
    if (!existing) return source;
    if (!existing.after.trim() && (!existing.before.trim() || existing.before.replaceAll('\r\n', '\n') === skillHeader)) return null;
    return existing.before + existing.after;
  }
  const newline = source?.includes('\r\n') ? '\r\n' : '\n';
  const block = [start, body, end].join('\n').replaceAll('\n', newline);
  if (existing) return existing.before + block + existing.after;
  const before = source ?? prefix;
  const separator = !before || before.endsWith(newline.repeat(2)) ? '' : before.endsWith(newline) ? newline : newline.repeat(2);
  return before + separator + block + newline;
}

export function planGuidance(project, core, cli, runner, requestedPlace) {
  const files = [...agentPaths, ...skillPaths].map(name => {
    const source = readTarget(project.directory, name);
    return {name, source, existing: splitBlock(source, name)};
  });
  const hasAgents = files.slice(0, agentPaths.length).some(file => file.existing);
  const hasSkills = files.slice(agentPaths.length).some(file => file.existing);
  const place = requestedPlace ?? (hasSkills && !hasAgents ? 'skills' : 'agents-md');
  const body = guide(core, cli, runner);
  const changes = [];
  for (const {name, source, existing} of files) {
    const isSkill = skillPaths.includes(name);
    let nextBody = null;
    if (place === 'skills' && isSkill) {
      if (source !== null && !existing) throw new Error(`${name}: exists without a Syntrofic guidance block`);
      nextBody = body;
    } else if (place === 'agents-md' && !isSkill && (source !== null || name === 'AGENTS.md')) {
      const outside = existing ? existing.before + existing.after : source ?? '';
      if (name !== 'GEMINI.md') nextBody = body;
      else if (!/^@(?:\.\/)?AGENTS\.md\r?$/m.test(outside)) nextBody = '@./AGENTS.md';
    }
    const next = replaceBlock(source, existing, nextBody, isSkill ? skillHeader : '');
    if (next !== source) changes.push({name, next, action: next === null ? 'removed' : source === null ? 'created' : 'updated'});
  }
  const status = changes.length === 0 ? 'current' : hasAgents || hasSkills ? 'stale' : 'missing';
  return {place, changes, status};
}

export function applyGuidance(project, changes) {
  for (const {name, next} of changes) {
    const file = join(project.directory, name);
    if (next === null) {
      unlinkSync(file);
      continue;
    }
    mkdirSync(dirname(file), {recursive: true});
    const temp = `${file}.${randomUUID()}.tmp`;
    const mode = lstatSync(file, {throwIfNoEntry: false})?.mode;
    try {
      writeFileSync(temp, next, {flag: 'wx', mode});
      renameSync(temp, file);
    } finally {
      if (lstatSync(temp, {throwIfNoEntry: false})) unlinkSync(temp);
    }
  }
}
