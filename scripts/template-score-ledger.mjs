#!/usr/bin/env node
// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Template audit ledger reader, writer, queue, stats, and wiki publisher.
 * @input Template scorecards, the pinned Astryx rubric, the Vue page registry,
 *   and the Sandbox block roster and historical seed.
 * @output Validated local template-scores.json updates, summaries, and optional
 *   publication to an explicitly selected Syntrofic wiki.
 * @position Ledger persistence for the public rubric. Category ids, weights,
 *   version, and grade bands are owned by the shipped template-quality doc.
 *
 * SYNC: Keep this schema aligned with apps/sandbox/src/data/templateAudits.ts.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {TEMPLATE_RUBRIC} from './template-score-rubric.mjs';
import {cloneWiki, commitAndPushLedger, wikiConfiguration as configureWiki, wikiCommitUrl as commitUrl} from './score-ledger-wiki.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const TEMPLATE_LEDGER_FILENAME = 'template-scores.json';
export const TEMPLATE_LEDGER_URL =
  'https://raw.githubusercontent.com/wiki/meta/astryx/template-scores.json';
export const TEMPLATE_LEDGER_PATH = path.join(ROOT, 'apps/playground/public/website', TEMPLATE_LEDGER_FILENAME);
export const TEMPLATE_LEDGER_SEED_PATH = path.join(
  ROOT, 'apps/playground/src/website/pages/sandbox/templateLedgerSeed.generated.json',
);
export const LEDGER_FETCH_TIMEOUT_MS = 10_000;
export const WIKI_BRANCH = 'master';
const WIKI_REMOTE_ENV = 'SYNTROFIC_TEMPLATE_WIKI_REMOTE';
const WIKI_BRANCH_ENV = 'SYNTROFIC_TEMPLATE_WIKI_BRANCH';

export const TEMPLATE_CATEGORIES = Object.freeze(
  TEMPLATE_RUBRIC.categories.map(({id, title, max}) =>
    Object.freeze({id, title, max}),
  ),
);

const CATEGORY_BY_ID = new Map(
  TEMPLATE_CATEGORIES.map(category => [category.id, category]),
);
const CATEGORY_STATUSES = new Set([
  'published',
  'inferred',
  'intermediate',
  'unresolved',
]);
const AUDIT_STATUSES = new Set(['historical', 'current']);
const LEDGER_FIELDS = new Set([
  'ledgerVersion',
  'rubricVersion',
  'updated',
  'about',
  'caveats',
  'templates',
]);
const AUDIT_FIELDS = new Set([
  'id',
  'score',
  'grade',
  'recordedGrade',
  'status',
  'lastAudited',
  'commit',
  'pr',
  'rubricVersion',
  'categories',
  'findings',
  'topFixes',
  'evidence',
  'notes',
]);
const SCORECARD_FIELDS = new Set(
  [...AUDIT_FIELDS].filter(field => field !== 'id' && field !== 'status'),
);
const CATEGORY_FIELDS = new Set(['score', 'status', 'note']);
const EVIDENCE_FIELDS = new Set(['label', 'href']);

const USAGE = `
Usage: node scripts/template-score-ledger.mjs <subcommand> [options]

Subcommands
  --queue                 Unaudited templates first, then oldest and lowest-scoring.
  --stats                 Coverage and score summary.
  --record <type/slug>    Write one page or block template audit.

Options
  --ledger <path|url>       Ledger source. Writes require a local path.
                            Default: apps/playground/public/website/template-scores.json,
                            starting from the bundled historical seed.
  --from <file|->           --record scorecard JSON; '-' reads stdin.
  --limit <n>               --queue row limit (default 5).
  --allow-regression <why>  Permit a lower score and put the reason in the commit.
  --push                    Commit and push to the wiki configured by
                            SYNTROFIC_TEMPLATE_WIKI_REMOTE. This cannot be used
                            with --ledger or --dry-run. The wiki branch defaults
                            to master (override: SYNTROFIC_TEMPLATE_WIKI_BRANCH).
  --dry-run                 Print the ledger diff and commit message; write nothing.
  --json                    Machine-readable queue/stats output.
`.trim();

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function assertNoUnknownFields(value, allowed, label) {
  const unknown = Object.keys(value).filter(key => !allowed.has(key));
  assert(
    unknown.length === 0,
    `${label}: unknown field(s): ${unknown.join(', ')}`,
  );
}

function assertNonEmptyString(value, label) {
  assert(
    typeof value === 'string' && value.trim() !== '',
    `${label} is required`,
  );
}

export function templateGrade(score) {
  return TEMPLATE_RUBRIC.grades.find(({min}) => score >= min)?.grade ?? 'F';
}

export function isTemplateId(id) {
  return (
    typeof id === 'string' &&
    /^(page|block)\/[A-Za-z0-9][A-Za-z0-9._-]*$/.test(id)
  );
}

function validateCategory(value, id, auditId) {
  assert(isRecord(value), `${auditId}: category ${id} must be an object`);
  assertNoUnknownFields(value, CATEGORY_FIELDS, `${auditId}: category ${id}`);
  const definition = CATEGORY_BY_ID.get(id);
  assert(definition, `${auditId}: unknown category id "${id}"`);
  assert(
    value.score === null ||
      (typeof value.score === 'number' &&
        Number.isFinite(value.score) &&
        value.score >= 0 &&
        value.score <= definition.max),
    `${auditId}: category ${id} score must be null or between 0 and ${definition.max}`,
  );
  assert(
    CATEGORY_STATUSES.has(value.status),
    `${auditId}: category ${id} has unknown status "${String(value.status)}"`,
  );
  assert(
    value.note === undefined || typeof value.note === 'string',
    `${auditId}: category ${id} note must be a string`,
  );
}

function validateEvidence(value, auditId, index) {
  assert(isRecord(value), `${auditId}: evidence ${index} must be an object`);
  assertNoUnknownFields(
    value,
    EVIDENCE_FIELDS,
    `${auditId}: evidence ${index}`,
  );
  assertNonEmptyString(value.label, `${auditId}: evidence ${index} label`);
  assert(
    value.href === undefined || typeof value.href === 'string',
    `${auditId}: evidence ${index} href must be a string`,
  );
}

export function validateAudit(value) {
  assert(isRecord(value), 'template audit must be an object');
  assertNoUnknownFields(value, AUDIT_FIELDS, 'template audit');
  assert(isTemplateId(value.id), `invalid template id "${String(value.id)}"`);
  assert(
    typeof value.score === 'number' &&
      Number.isFinite(value.score) &&
      value.score >= 0 &&
      value.score <= 100,
    `${value.id}: score must be between 0 and 100`,
  );
  const expectedGrade = templateGrade(value.score);
  assert(
    value.grade === expectedGrade,
    `${value.id}: grade ${String(value.grade)} contradicts score ${value.score}; expected ${expectedGrade}`,
  );
  assert(
    AUDIT_STATUSES.has(value.status),
    `${value.id}: status must be historical or current`,
  );
  assertNonEmptyString(value.lastAudited, `${value.id}: lastAudited`);
  assertNonEmptyString(value.commit, `${value.id}: commit`);
  assertNonEmptyString(value.rubricVersion, `${value.id}: rubricVersion`);
  assert(
    value.recordedGrade === undefined ||
      typeof value.recordedGrade === 'string',
    `${value.id}: recordedGrade must be a string`,
  );
  assert(
    value.pr === undefined || (Number.isInteger(value.pr) && value.pr > 0),
    `${value.id}: pr must be a positive integer`,
  );
  assert(
    isRecord(value.categories),
    `${value.id}: categories must be an object`,
  );
  for (const [id, category] of Object.entries(value.categories)) {
    validateCategory(category, id, value.id);
  }
  if (value.status === 'current') {
    const categoryIds = Object.keys(value.categories);
    const missing = TEMPLATE_CATEGORIES.filter(
      category => !Object.hasOwn(value.categories, category.id),
    ).map(category => category.id);
    assert(
      categoryIds.length === TEMPLATE_CATEGORIES.length && missing.length === 0,
      `${value.id}: current audits must include all seven categories` +
        (missing.length ? `; missing ${missing.join(', ')}` : ''),
    );
    const categoryScores = TEMPLATE_CATEGORIES.map(
      category => value.categories[category.id].score,
    );
    assert(
      categoryScores.every(score => typeof score === 'number'),
      `${value.id}: current audit category scores cannot be null`,
    );
    const categoryTotal = categoryScores.reduce((sum, score) => sum + score, 0);
    assert(
      Math.abs(categoryTotal - value.score) < 1e-9,
      `${value.id}: category scores total ${categoryTotal}, not overall score ${value.score}`,
    );
  }
  for (const field of ['findings', 'topFixes']) {
    assert(
      Array.isArray(value[field]),
      `${value.id}: ${field} must be an array`,
    );
    assert(
      value[field].every(item => typeof item === 'string'),
      `${value.id}: ${field} entries must be strings`,
    );
  }
  assert(
    Array.isArray(value.evidence),
    `${value.id}: evidence must be an array`,
  );
  value.evidence.forEach((item, index) =>
    validateEvidence(item, value.id, index),
  );
  assert(
    typeof value.notes === 'string',
    `${value.id}: notes must be a string`,
  );
  return value;
}

export function validateLedger(value) {
  assert(isRecord(value), 'template ledger must be an object');
  assertNoUnknownFields(value, LEDGER_FIELDS, 'template ledger');
  assert(
    Number.isInteger(value.ledgerVersion) && value.ledgerVersion > 0,
    'template ledger: ledgerVersion must be a positive integer',
  );
  assertNonEmptyString(value.rubricVersion, 'template ledger: rubricVersion');
  assertNonEmptyString(value.updated, 'template ledger: updated');
  assert(
    value.about === undefined || typeof value.about === 'string',
    'template ledger: about must be a string',
  );
  assert(
    value.caveats === undefined ||
      (Array.isArray(value.caveats) &&
        value.caveats.every(caveat => typeof caveat === 'string')),
    'template ledger: caveats must be an array of strings',
  );
  assert(
    Array.isArray(value.templates),
    'template ledger: templates must be an array',
  );
  value.templates.forEach(validateAudit);
  const ids = value.templates.map(audit => audit.id);
  assert(
    new Set(ids).size === ids.length,
    'template ledger: duplicate template ids',
  );
  return value;
}

const isUrl = source => /^https?:\/\//.test(source);

export async function loadLedger(
  source,
  {timeoutMs = LEDGER_FETCH_TIMEOUT_MS} = {},
) {
  try {
    let text;
    if (isUrl(source)) {
      const response = await fetch(source, {
        redirect: 'follow',
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText}`);
      }
      text = await response.text();
    } else {
      text = fs.readFileSync(source, 'utf8');
    }
    return {ledger: validateLedger(JSON.parse(text)), error: null};
  } catch (error) {
    const message =
      error.name === 'TimeoutError'
        ? `no response within ${timeoutMs}ms`
        : error.message;
    return {ledger: null, error: `${source}: ${message}`};
  }
}

export function listTemplates(repoRoot = ROOT) {
  const playground = 'apps/playground/src';
  const pageRegistry = path.join(repoRoot, playground, 'website/data/portedTemplates.ts');
  const blockRoster = path.join(repoRoot, playground, 'website/pages/sandbox/sandboxTemplateAuditBlocks.generated.json');
  const reference = '.reference/node_modules/@astryxdesign/cli/assets/templates';
  const roster = [];
  const registryText = fs.readFileSync(pageRegistry, 'utf8');

  // The registry maps the public route id to its real Vue entry point.
  const templateEntry = /^\s*(?:'([\w-]+)'|([\w-]+)):\s*portedTemplate\('[^'\n]*',\s*'([\w/-]+\.vue)'/gm;
  for (const [, quoted, bare, code] of registryText.matchAll(templateEntry)) {
    const slug = quoted ?? bare;
    const codePath = `${playground}/templates/${code}`;
    if (!fs.existsSync(path.join(repoRoot, codePath))) continue;
    roster.push({
      id: `page/${slug}`, type: 'page', slug, codePath,
      docPath: `${reference}/pages/${slug}/template.doc.mjs`,
    });
  }

  // The checked-in Sandbox data includes official roster entries without a
  // Vue preview. They keep their original identity and point to pinned source.
  const blocks = JSON.parse(fs.readFileSync(blockRoster, 'utf8'));
  for (const {slug, component} of blocks) {
    const id = `block/${slug}`;
    assert(isTemplateId(id) && /^[A-Za-z0-9_-]+$/.test(component), `invalid block roster entry ${id}`);
    const local = `${playground}/website/pages/sandbox/blocks/${component}/${slug}.vue`;
    const source = `${reference}/blocks/components/${component}/${slug}`;
    roster.push({
      id, type: 'block', slug,
      codePath: fs.existsSync(path.join(repoRoot, local)) ? local : `${source}.tsx`,
      docPath: `${source}.doc.mjs`,
    });
  }
  assert(new Set(roster.map(entry => entry.id)).size === roster.length, 'template roster has duplicate ids');
  return roster.sort((a, b) => a.id.localeCompare(b.id));
}

export function buildRoster(ledger, templates = listTemplates()) {
  validateLedger(ledger);
  const byId = new Map(ledger.templates.map(audit => [audit.id, audit]));
  const roster = templates.map(template => ({
    ...template,
    live: true,
    audit: byId.get(template.id) ?? null,
  }));
  const liveIds = new Set(roster.map(row => row.id));
  for (const audit of ledger.templates) {
    if (liveIds.has(audit.id)) continue;
    const [type, slug] = audit.id.split('/');
    roster.push({id: audit.id, type, slug, live: false, audit});
  }
  return roster.sort((a, b) => a.id.localeCompare(b.id));
}

export function buildQueue(roster, limit = Infinity) {
  const unaudited = roster
    .filter(row => row.live && !row.audit)
    .sort((a, b) => a.id.localeCompare(b.id))
    .map(row => ({id: row.id, why: 'never audited'}));
  const audited = roster
    .filter(row => row.audit)
    .sort((a, b) => {
      const byDate = String(a.audit.lastAudited).localeCompare(
        String(b.audit.lastAudited),
      );
      if (byDate !== 0) return byDate;
      if (a.audit.score !== b.audit.score) return a.audit.score - b.audit.score;
      return a.id.localeCompare(b.id);
    })
    .map(row => ({
      id: row.id,
      why:
        `audited ${row.audit.lastAudited} · ${row.audit.grade} ` +
        `${row.audit.score.toFixed(1)}${row.live ? '' : ' · NO LONGER IN THE ROSTER'}`,
    }));
  return [...unaudited, ...audited].slice(0, limit);
}

export function buildStats(roster) {
  const live = roster.filter(row => row.live);
  const audited = live.filter(row => row.audit);
  const scores = audited.map(row => row.audit.score);
  const grades = {A: 0, B: 0, C: 0, D: 0, F: 0};
  for (const row of audited) grades[row.audit.grade] += 1;
  const byType = {};
  for (const type of ['page', 'block']) {
    const rows = live.filter(row => row.type === type);
    byType[type] = {
      total: rows.length,
      audited: rows.filter(row => row.audit).length,
    };
  }
  return {
    total: live.length,
    audited: audited.length,
    unaudited: live.length - audited.length,
    percentAudited: live.length
      ? Math.round((audited.length / live.length) * 1000) / 10
      : 0,
    meanScore: scores.length
      ? Math.round(
          (scores.reduce((sum, score) => sum + score, 0) / scores.length) * 10,
        ) / 10
      : null,
    grades,
    byType,
    oldestAudit: audited.map(row => row.audit.lastAudited).sort()[0] ?? null,
    newestAudit:
      audited
        .map(row => row.audit.lastAudited)
        .sort()
        .at(-1) ?? null,
    orphanRows: roster.filter(row => !row.live).map(row => row.id),
  };
}

export function applyScorecard(existing, scorecard, {id}) {
  assert(isTemplateId(id), `invalid template id "${String(id)}"`);
  assert(isRecord(scorecard), `${id}: scorecard must be an object`);
  assertNoUnknownFields(scorecard, SCORECARD_FIELDS, `${id}: scorecard`);

  const next = {
    id,
    score: null,
    grade: null,
    status: 'current',
    lastAudited: null,
    commit: null,
    rubricVersion: null,
    categories: {},
    findings: [],
    topFixes: [],
    evidence: [],
    notes: '',
    ...structuredClone(scorecard),
    id,
    status: 'current',
  };

  if (!Object.hasOwn(scorecard, 'grade'))
    next.grade = templateGrade(next.score);
  return validateAudit(next);
}

export function commitMessage(entry, {regression = null} = {}) {
  const subject =
    `template scores: ${entry.id} ${entry.grade} (${entry.score.toFixed(1)}), ` +
    `rubric ${entry.rubricVersion}`;
  if (!regression) return {subject, body: ''};
  return {
    subject,
    body: [
      `Regression allowed: ${regression.reason}`,
      '',
      `Score ${regression.from.toFixed(1)} → ${entry.score.toFixed(1)}.`,
    ].join('\n'),
  };
}

function wikiConfiguration(remote, branch) {
  return configureWiki(WIKI_REMOTE_ENV, WIKI_BRANCH_ENV, remote, branch);
}

export function ensureWikiClone(dir, remote, branch) {
  cloneWiki(dir, wikiConfiguration(remote, branch));
  return dir;
}

export function repoFromWikiRemote(remote) {
  const config = wikiConfiguration(remote);
  return `syntrofic/${config.repository}`;
}

export function wikiCommitUrl(sha, remote) {
  return commitUrl(sha, wikiConfiguration(remote));
}

function unifiedDiff(before, after, label) {
  const dir = fs.mkdtempSync(
    path.join(os.tmpdir(), 'template-score-ledger-diff-'),
  );
  try {
    const a = path.join(dir, 'a');
    const b = path.join(dir, 'b');
    fs.writeFileSync(a, before);
    fs.writeFileSync(b, after);
    try {
      execFileSync(
        'diff',
        ['-u', '-L', `a/${label}`, '-L', `b/${label}`, a, b],
        {encoding: 'utf8'},
      );
      return '';
    } catch (error) {
      if (error.status === 1) return String(error.stdout);
      throw error;
    }
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
}

export function commitAndPush(dir, file, apply, {attempts = 2, remote, branch} = {}) {
  return commitAndPushLedger(dir, file, apply, {
    config: wikiConfiguration(remote, branch), filename: TEMPLATE_LEDGER_FILENAME, attempts,
  });
}

function parseArgs(argv) {
  const args = Object.create(null);
  const flags = new Set(['queue', 'stats', 'push', 'dry-run', 'json', 'help']);
  const fields = new Set(['record', 'ledger', 'from', 'limit', 'allow-regression']);
  for (let index = 0; index < argv.length; index++) {
    const argument = argv[index];
    const key = argument === '-h' ? 'help' : argument.startsWith('--') ? argument.slice(2) : null;
    assert(key && (flags.has(key) || fields.has(key)), `unknown argument ${argument}`);
    assert(!Object.hasOwn(args, key), `duplicate argument --${key}`);
    if (flags.has(key)) {
      args[key] = true;
    } else {
      const value = argv[++index];
      assert(value !== undefined && !value.startsWith('--') && value.trim(), `--${key} needs a value`);
      args[key] = value;
    }
  }
  return args;
}

const flagValue = value => typeof value === 'string' ? value : null;
const readSeed = () => fs.readFileSync(TEMPLATE_LEDGER_SEED_PATH, 'utf8');

async function readLedgerForCommand(args) {
  const source = flagValue(args.ledger) ?? TEMPLATE_LEDGER_PATH;
  if (args.ledger === undefined && !fs.existsSync(source)) {
    return validateLedger(JSON.parse(readSeed()));
  }
  const result = await loadLedger(source);
  if (!result.ledger) throw new Error(result.error);
  return result.ledger;
}

async function cmdQueue(args) {
  let ledger;
  try {
    ledger = await readLedgerForCommand(args);
  } catch (error) {
    console.error(`template-score-ledger: ${error.message}`);
    return 1;
  }
  const parsedLimit = Number.parseInt(flagValue(args.limit) || '5', 10);
  const limit =
    Number.isInteger(parsedLimit) && parsedLimit > 0 ? parsedLimit : 5;
  const queue = buildQueue(buildRoster(ledger), limit);
  if (args.json) console.log(JSON.stringify(queue, null, 2));
  else if (queue.length === 0) console.log('No templates in the queue.');
  else
    queue.forEach((row, index) =>
      console.log(`${index + 1}. ${row.id} — ${row.why}`),
    );
  return 0;
}

async function cmdStats(args) {
  let ledger;
  try {
    ledger = await readLedgerForCommand(args);
  } catch (error) {
    console.error(`template-score-ledger: ${error.message}`);
    return 1;
  }
  const stats = buildStats(buildRoster(ledger));
  if (args.json) console.log(JSON.stringify(stats, null, 2));
  else {
    console.log(
      `Template audit ledger — v${ledger.ledgerVersion}, rubric v${ledger.rubricVersion}`,
    );
    console.log(
      `  Audited:  ${stats.audited}/${stats.total} (${stats.percentAudited}%)`,
    );
    console.log(
      `  Mean:     ${stats.meanScore === null ? '—' : stats.meanScore.toFixed(1)}`,
    );
    console.log(
      `  Grades:   ${Object.entries(stats.grades)
        .map(([grade, count]) => `${grade} ${count}`)
        .join(' · ')}`,
    );
    console.log(
      `  Pages:    ${stats.byType.page.audited}/${stats.byType.page.total}`,
    );
    console.log(
      `  Blocks:   ${stats.byType.block.audited}/${stats.byType.block.total}`,
    );
  }
  return 0;
}

async function cmdRecord(args) {
  const id = flagValue(args.record);
  if (!isTemplateId(id)) {
    console.error(
      'template-score-ledger --record: pass a template id such as page/centered-hero or block/AppShellShowcase',
    );
    return 1;
  }
  const source = flagValue(args.from);
  if (!source) {
    console.error(
      'template-score-ledger --record: --from <scorecard.json|-> is required',
    );
    return 1;
  }

  let scorecard;
  try {
    scorecard = JSON.parse(
      source === '-'
        ? fs.readFileSync(0, 'utf8')
        : fs.readFileSync(source, 'utf8'),
    );
  } catch (error) {
    console.error(
      `template-score-ledger --record: could not read ${source} — ${error.message}`,
    );
    return 1;
  }

  const push = Boolean(args.push);
  const dryRun = Boolean(args['dry-run']);
  const sourceLedger = flagValue(args.ledger);
  if (sourceLedger && isUrl(sourceLedger)) {
    console.error('template-score-ledger --record: --ledger must be a local path');
    return 1;
  }
  const ledgerPath = sourceLedger ? path.resolve(sourceLedger) : TEMPLATE_LEDGER_PATH;

  const rosterIds = new Set(listTemplates().map(template => template.id));
  if (!rosterIds.has(id)) {
    console.log(
      `template-score-ledger: warning — ${id} is not in the current page/block roster; recording anyway.`,
    );
  }

  const applyOnce = (target = ledgerPath) => {
    const existing = fs.lstatSync(target, {throwIfNoEntry: false});
    assert(!existing || existing.isFile(), `${target} must be a regular file`);
    const raw = existing ? fs.readFileSync(target, 'utf8') : readSeed();
    const ledger = validateLedger(JSON.parse(raw));
    const index = ledger.templates.findIndex(audit => audit.id === id);
    const before = index === -1 ? null : ledger.templates[index];
    const after = applyScorecard(before, scorecard, {id});
    let regression = null;
    if (before && after.score < before.score) {
      const reason = flagValue(args['allow-regression']);
      if (!reason) {
        throw new Error(
          `refusing — score decreased ${before.score} -> ${after.score}; re-run with --allow-regression "<why>"`,
        );
      }
      regression = {reason: String(reason), from: before.score};
    }
    if (index === -1) ledger.templates.push(after);
    else ledger.templates[index] = after;
    ledger.templates.sort((a, b) => a.id.localeCompare(b.id));
    ledger.updated = new Date().toISOString().slice(0, 10);
    validateLedger(ledger);
    return {
      before,
      after,
      regression,
      raw,
      text: `${JSON.stringify(ledger, null, 2)}\n`,
      message: commitMessage(after, {regression}),
    };
  };

  try {
    if (dryRun) {
      const applied = applyOnce();
      console.log(
        unifiedDiff(applied.raw, applied.text, TEMPLATE_LEDGER_FILENAME) ||
          `(${TEMPLATE_LEDGER_FILENAME} is already unchanged)`,
      );
      console.log('--- commit message ---');
      console.log(applied.message.subject);
      if (applied.message.body) console.log(`\n${applied.message.body}`);
      console.log('template-score-ledger: --dry-run — nothing written or pushed.');
      return 0;
    }

    if (push) {
      const config = wikiConfiguration();
      // Validate the scorecard before opening a network connection.
      applyScorecard(null, scorecard, {id});
      const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'syntrofic-template-wiki-'));
      try {
        const repoDir = ensureWikiClone(path.join(scratch, 'wiki'), config.remote, config.branch);
        const target = path.join(repoDir, TEMPLATE_LEDGER_FILENAME);
        const result = commitAndPush(repoDir, target, () => applyOnce(target), config);
        const {after} = result.applied;
        const status = result.sha ? `pushed ${result.sha.slice(0, 10)}` : 'wiki already up to date';
        console.log(`template-score-ledger: recorded ${id} — ${after.grade} ${after.score.toFixed(1)} (${status})`);
        if (result.url) console.log(`  wiki: ${result.url}`);
      } finally {
        fs.rmSync(scratch, {recursive: true, force: true});
      }
      return 0;
    }

    recordLocal(ledgerPath, applyOnce);
    console.log(`template-score-ledger: recorded ${id} in ${ledgerPath}`);
    return 0;
  } catch (error) {
    console.error(`template-score-ledger --record: ${error.message}`);
    return 1;
  }
}

function recordLocal(target, apply) {
  const lock = `${target}.lock`;
  const fd = fs.openSync(lock, 'wx');
  let temporary;
  try {
    const applied = apply(target);
    const directory = path.dirname(target);
    temporary = fs.mkdtempSync(path.join(directory, '.template-score-ledger-'));
    const file = path.join(temporary, TEMPLATE_LEDGER_FILENAME);
    const mode = fs.statSync(target, {throwIfNoEntry: false})?.mode ?? 0o644;
    fs.writeFileSync(file, applied.text, {mode: mode & 0o777});
    fs.renameSync(file, target);
  } finally {
    try {
      if (temporary) fs.rmSync(temporary, {recursive: true, force: true});
    } finally {
      fs.closeSync(fd);
      fs.unlinkSync(lock);
    }
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(USAGE);
    return 0;
  }
  const commands = [args.queue, args.stats, args.record].filter(Boolean);
  assert(commands.length <= 1, 'choose one of --queue, --stats or --record');
  if (args.record) {
    assert(!args.push || (!args.ledger && !args['dry-run']), '--push cannot be used with --ledger or --dry-run');
    assert(!args.limit && !args.json, '--limit and --json apply to queue/stats');
    return cmdRecord(args);
  }
  assert(!args.push && !args['dry-run'] && !args.from && !args['allow-regression'],
    'record options require --record <type/slug>');
  if (args.queue) return cmdQueue(args);
  if (args.stats) return cmdStats(args);
  console.log(USAGE);
  return 1;
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1])
) {
  main().then(
    code => process.exit(code),
    error => {
      console.error(`template-score-ledger: ${error.message}`);
      process.exit(1);
    },
  );
}
