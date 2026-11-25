#!/usr/bin/env node
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from the Astryx v0.7.17 component ledger CLI for the Vue Sandbox.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {cloneWiki, commitAndPushLedger, wikiConfiguration} from './score-ledger-wiki.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROSTER_PATH = 'apps/playground/src/website/pages/sandbox/componentScoresRoster.ts';
export const LEDGER_FILENAME = 'component-scores.json';
export const DEFAULT_LEDGER_PATH = path.join(ROOT, 'apps/playground/public/website', LEDGER_FILENAME);
export const DEFAULT_LEDGER_URL = 'https://raw.githubusercontent.com/wiki/meta/astryx/component-scores.json';
export const LEDGER_FETCH_TIMEOUT_MS = 10_000;
const WIKI_REMOTE_ENV = 'SYNTROFIC_COMPONENT_WIKI_REMOTE';
const WIKI_BRANCH_ENV = 'SYNTROFIC_COMPONENT_WIKI_BRANCH';
const ISSUE_REPO_ENV = 'SYNTROFIC_COMPONENT_ISSUE_REPO';

const USAGE = `
Usage: node scripts/score-ledger.mjs <command> [options]

  --queue                        Unaudited components first, then oldest and weakest.
  --stats                        Coverage, grade, block and section statistics.
  --check                        Standing or regression check for changed components.
  --record <package/Component>   Validate and write one component scorecard.
  --file-issues <package/Component>
                                 File and link open BLOCK issues for grading and promotion audits.

  --ledger <path|url>            Default: apps/playground/public/website/component-scores.json.
                                  Read-only commands can also use an explicit HTTP(S) URL.
  --base-ledger <path|url>       Baseline for --check. Without one, report standing only.
  --components <a,b,c>           Components for --check, optionally package-qualified.
  --analysis <file>              Changed component names from PR analysis JSON for --check.
  --package <name>               Disambiguate a bare component name.
  --from <file|->                Scorecard JSON for --record. '-' reads stdin.
  --limit <n>                    Queue size (default: 5).
  --allow-regression <reason>    Record a score drop or additional BLOCKs with provenance.
  --push                         Use ${WIKI_REMOTE_ENV} and optional ${WIKI_BRANCH_ENV}.
  --repo <owner/name>            GitHub repository for --file-issues. Can also set ${ISSUE_REPO_ENV}.
  --dry-run                      Preview ledger changes or issue bodies.
  --json                         Machine-readable queue, statistics, or check.
`.trim();

const isUrl = source => /^https?:\/\//.test(source);
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const hasText = value => typeof value === 'string' && value.trim().length > 0;
const fail = (condition, message) => {if (!condition) throw new Error(message);};

export const SECTION_WEIGHTS = Object.freeze({
  a11y: 16,
  theming: 14,
  api: 14,
  behavior: 12,
  design_objective: 6,
  design_rendered: 4,
  testing: 8,
  code_health: 8,
  docs: 8,
  i18n_rtl: 5,
  responsive: 5,
});

/** Section id -> the rubric's own heading. */
export const SECTION_TITLES = Object.freeze({
  a11y: '§1 Accessibility & operable paths',
  theming: '§2 Theming & token integrity',
  api: '§3 Public API contract',
  behavior: '§4 Behavior correctness & states',
  design_objective: '§5a Design conventions — objective',
  design_rendered: '§5b Design conventions — rendered',
  testing: '§6 Testing & verification',
  code_health: '§7 Code health (React & DOM)',
  docs: '§8 Docs, Storybook & docsite',
  i18n_rtl: '§9 i18n & RTL',
  responsive: '§10 Responsive & touch',
});

export const SECTION_IDS = Object.freeze(Object.keys(SECTION_WEIGHTS));

/**
 * Section states.
 *   scored       — a number was produced from evidence.
 *   limited      — fewer than 1/3 of the section's items gave a non-vacuous
 *                  verdict; reported for information, weight redistributed.
 *   not_measured — nobody looked (the §5b screenshot gate). Never 0.
 *   na           — structurally inapplicable, with a reason.
 *   unpublished  — the section WAS audited and is inside `score`, but the audit
 *                  of record published only the total. Not one of the rubric's
 *                  four states: it exists for the seeded rows, whose calibration
 *                  record reported totals only. Inventing the per-section split
 *                  would be fabrication, and `not_measured` would be a lie in
 *                  the other direction — it would claim nobody looked.
 */
export const SECTION_STATES = Object.freeze([
  'scored',
  'limited',
  'not_measured',
  'na',
  'unpublished',
]);

/**
 * Audit modes and the lifecycle each mode owns. Legacy word aliases remain
 * readable because the wiki ledger already contains them; every new scorecard
 * is normalized to the one-letter rubric code.
 */
export const AUDIT_MODES = Object.freeze({
  N: Object.freeze({
    code: 'N',
    label: 'Night Watch',
    aliases: Object.freeze(['n', 'nightly', 'night-watch', 'night watch']),
    filesBlockIssues: false,
  }),
  O: Object.freeze({
    code: 'O',
    label: 'grading',
    aliases: Object.freeze(['o', 'grading', 'on-demand', 'on demand']),
    filesBlockIssues: true,
  }),
  P: Object.freeze({
    code: 'P',
    label: 'promotion',
    aliases: Object.freeze(['p', 'promotion']),
    filesBlockIssues: true,
  }),
  R: Object.freeze({
    code: 'R',
    label: 'review',
    aliases: Object.freeze(['r', 'review']),
    filesBlockIssues: false,
  }),
});

const AUDIT_MODE_BY_ALIAS = new Map(
  Object.values(AUDIT_MODES).flatMap(policy =>
    policy.aliases.map(alias => [alias, policy]),
  ),
);

/** Resolve a scorecard or legacy ledger mode to its lifecycle policy. */
export function auditModePolicy(mode) {
  return typeof mode === 'string'
    ? (AUDIT_MODE_BY_ALIAS.get(mode.trim().toLowerCase()) ?? null)
    : null;
}

/** Rubric §2 grade bands. */
export const GRADE_BANDS = Object.freeze([
  {grade: 'A', min: 90},
  {grade: 'B', min: 80},
  {grade: 'C', min: 70},
  {grade: 'D', min: 60},
  {grade: 'F', min: 0},
]);

/**
 * Letter for a score. Any open BLOCK caps the overall grade at C regardless of
 * arithmetic (rubric §2, grade table).
 */
export function gradeFor(score, openBlocks = 0) {
  if (typeof score !== 'number') return null;
  const band = GRADE_BANDS.find(b => score >= b.min);
  const letter = band ? band.grade : 'F';
  if (openBlocks > 0 && (letter === 'A' || letter === 'B')) return 'C';
  return letter;
}

/** Read the public pinned package groups shared by the Vue Sandbox. */
function readPackageRoster(repoRoot) {
  const source = fs.readFileSync(path.join(repoRoot, ROSTER_PATH), 'utf8');
  const groups = new Map();
  for (const [, pkg, names] of source.matchAll(/^  ([a-z][a-z0-9-]*): \[([\s\S]*?)^  \],/gm)) {
    fail(!groups.has(pkg), `duplicate component roster package ${pkg}`);
    const components = [...names.matchAll(/"([A-Z][A-Za-z0-9]*)"/g)].map(([, name]) => name);
    fail(components.length && new Set(components).size === components.length, `invalid roster for ${pkg}`);
    groups.set(pkg, components);
  }
  fail(groups.size, 'no component packages found in the Sandbox roster');
  return groups;
}

export const LEDGER_PACKAGES = Object.freeze(
  [...readPackageRoster(ROOT).keys()].map(name => Object.freeze({name})),
);
const LEDGER_PACKAGE_NAMES = LEDGER_PACKAGES.map(pkg => pkg.name);

export function listComponents(repoRoot = ROOT) {
  return [...readPackageRoster(repoRoot)].flatMap(([pkg, names]) =>
    names.map(component => ({component, package: pkg})),
  ).sort((a, b) => a.component.localeCompare(b.component) || a.package.localeCompare(b.package));
}

export async function loadLedger(
  source,
  {timeoutMs = LEDGER_FETCH_TIMEOUT_MS} = {},
) {
  try {
    let text;
    if (isUrl(source)) {
      const res = await fetch(source, {
        redirect: 'follow',
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
      text = await res.text();
    } else {
      text = fs.readFileSync(source, 'utf8');
    }
    return {ledger: validateLedger(JSON.parse(text)), error: null};
  } catch (error) {
    // `AbortSignal.timeout` rejects with a TimeoutError whose message is just
    // "The operation was aborted" — say what actually happened instead.
    const message =
      error.name === 'TimeoutError'
        ? `no response within ${timeoutMs}ms`
        : error.message;
    return {ledger: null, error: `${source}: ${message}`};
  }
}

export const entryId = e => `${e.package || 'unknown'}/${e.component}`;

/**
 * Index a ledger by `package/Component`, with a secondary multimap by bare
 * name for callers (analyze-pr.js, `--record <Component>`) that only have one.
 * @returns {{byId: Map<string, object>, byName: Map<string, object[]>}}
 */
export function indexLedger(ledger) {
  const byId = new Map();
  const byName = new Map();
  for (const entry of ledger.components) {
    byId.set(entryId(entry), entry);
    const list = byName.get(entry.component) || [];
    list.push(entry);
    byName.set(entry.component, list);
  }
  return {byId, byName};
}

/**
 * Resolve a bare component name against the live roster. A name that exists in
 * two packages resolves to two components — the caller must handle both, not
 * pick one.
 */
export function resolveName(name, components = listComponents()) {
  return components.filter(c => c.component === name);
}

/**
 * Join the live roster with the ledger.
 * Every live component gets a row; `entry` is null when nobody has audited it.
 * A ledger row with no live component is surfaced too (`live: false`) rather
 * than silently dropped — that is how a rename or deletion shows up.
 */
export function buildRoster(ledger, components = listComponents()) {
  const {byId} = indexLedger(ledger);
  const roster = components.map(c => ({
    id: `${c.package}/${c.component}`,
    component: c.component,
    package: c.package,
    live: true,
    entry: byId.get(`${c.package}/${c.component}`) || null,
  }));
  const liveIds = new Set(roster.map(r => r.id));
  for (const entry of ledger.components) {
    if (liveIds.has(entryId(entry))) continue;
    roster.push({
      id: entryId(entry),
      component: entry.component,
      package: entry.package || 'unknown',
      live: false,
      entry,
    });
  }
  return roster.sort(
    (a, b) =>
      a.component.localeCompare(b.component) ||
      a.package.localeCompare(b.package),
  );
}

/** Normalize one section entry, filling the rubric weight and defaults. */
export function readSection(entry, id) {
  const raw = (entry && entry.sections && entry.sections[id]) || null;
  return {
    score: raw && raw.score !== undefined ? raw.score : null,
    weight: raw && raw.weight !== undefined ? raw.weight : SECTION_WEIGHTS[id],
    state: raw && raw.state ? raw.state : 'not_measured',
    blocks: (raw && raw.blocks) || [],
    note: (raw && raw.note) || null,
  };
}

export const openBlockCount = entry =>
  entry && entry.blocks && typeof entry.blocks.count === 'number'
    ? entry.blocks.count
    : 0;

export const blockList = entry =>
  (entry && entry.blocks && entry.blocks.open) || [];

const isAudited = entry => !!entry && entry.status === 'audited';

export function compareEntry(component, baseEntry, headEntry) {
  const result = {
    component,
    verdict: 'pass',
    reason: '',
    baseScore: baseEntry ? (baseEntry.score ?? null) : null,
    headScore: headEntry ? (headEntry.score ?? null) : null,
    baseBlocks: openBlockCount(baseEntry),
    headBlocks: openBlockCount(headEntry),
    newBlocks: [],
  };

  if (!isAudited(headEntry)) {
    result.reason = headEntry
      ? 'unaudited — no baseline, the first audit sets it'
      : 'not in the ledger — unaudited, no baseline';
    return result;
  }
  if (!isAudited(baseEntry)) {
    result.reason = 'first audit — no prior score to ratchet against';
    return result;
  }

  if ((baseEntry.rubricVersion || null) !== (headEntry.rubricVersion || null)) {
    result.verdict = 'incomparable';
    result.reason =
      'incomparable — rubric version changed ' +
      `(${baseEntry.rubricVersion || 'none'} -> ${headEntry.rubricVersion || 'none'}); ` +
      `re-audit this entry under ${headEntry.rubricVersion || 'the new version'}`;
    return result;
  }

  const baseIds = new Set(blockList(baseEntry).map(b => b.id));
  const newBlocks = blockList(headEntry).filter(b => !baseIds.has(b.id));
  result.newBlocks = newBlocks;

  // A count that rises without a named id is still a new BLOCK: an entry may
  // name only a subset of its BLOCKs, so the count is the authority.
  const countRose = result.headBlocks > result.baseBlocks;

  if (newBlocks.length > 0 || countRose) {
    result.verdict = 'fail';
    result.reason = newBlocks.length
      ? `new BLOCK: ${newBlocks.map(b => `${b.id} (${b.summary})`).join('; ')}`
      : `open BLOCK count rose ${result.baseBlocks} -> ${result.headBlocks}`;
    return result;
  }

  if (
    typeof result.headScore === 'number' &&
    typeof result.baseScore === 'number' &&
    result.headScore < result.baseScore
  ) {
    result.verdict = 'fail';
    result.reason = `score decreased ${result.baseScore} -> ${result.headScore}`;
    return result;
  }

  result.reason =
    typeof result.headScore === 'number' &&
    typeof result.baseScore === 'number' &&
    result.headScore > result.baseScore
      ? `improved ${result.baseScore} -> ${result.headScore}`
      : 'unchanged';
  return result;
}

function checkTargets(components, ledger, roster) {
  const {byName} = indexLedger(ledger);
  const targets = new Map();
  for (const item of components) {
    if (typeof item !== 'string') {
      targets.set(entryId(item), item);
      continue;
    }
    const matches = resolveName(item, roster);
    const rows = matches.length ? matches : byName.get(item) ?? [{component: item, package: null}];
    for (const row of rows) targets.set(entryId(row), row);
  }
  return [...targets.values()];
}

function checkLabel(target, roster) {
  return resolveName(target.component, roster).length > 1 ? entryId(target) : target.component;
}

export function runRatchet(components, baseLedger, headLedger, roster = listComponents()) {
  const base = baseLedger ? indexLedger(baseLedger).byId : new Map();
  const head = indexLedger(headLedger).byId;
  const results = checkTargets(components, headLedger, roster).map(target => {
    const id = entryId(target);
    return compareEntry(checkLabel(target, roster), base.get(id) ?? null, head.get(id) ?? null);
  });
  return {results, failed: results.some(result => result.verdict === 'fail')};
}

export function standingFor(component, entry, repo) {
  if (!isAudited(entry)) {
    return {component, status: 'unaudited', verdict: 'no baseline — judged on merits', line: null};
  }
  const blocks = openBlockCount(entry);
  const links = blockList(entry).filter(block => block.issue).map(block =>
    repo ? `[#${block.issue}](https://github.com/${repo}/issues/${block.issue})` : `#${block.issue}`);
  const debt = blocks ? `${blocks} recorded BLOCK${blocks === 1 ? '' : 's'}` : 'no open BLOCKs';
  return {
    component, status: 'audited', verdict: 'known debt, unchanged', score: entry.score,
    grade: entry.grade, blocks,
    line: `**${entry.grade}** ${fmtScore(entry.score)} · ${debt}${links.length ? ` (${links.join(', ')})` : ''}` +
      ` · audited ${entry.lastAudited} under rubric v${entry.rubricVersion}`,
  };
}

export function buildQueue(roster, limit = Infinity) {
  const unaudited = roster
    .filter(r => r.live && !isAudited(r.entry))
    .sort((a, b) => a.component.localeCompare(b.component))
    .map(r => ({
      component: r.component,
      package: r.package,
      why: 'never audited',
    }));

  const audited = roster
    .filter(r => isAudited(r.entry))
    .sort((a, b) => {
      const byDate = String(a.entry.lastAudited || '').localeCompare(
        String(b.entry.lastAudited || ''),
      );
      if (byDate !== 0) return byDate;
      const as = a.entry.score ?? Infinity;
      const bs = b.entry.score ?? Infinity;
      if (as !== bs) return as - bs;
      return a.component.localeCompare(b.component);
    })
    .map(r => ({
      component: r.component,
      package: r.package,
      why:
        `audited ${r.entry.lastAudited} · ${r.entry.grade} ${fmtScore(r.entry.score)} · ` +
        `${openBlockCount(r.entry)} open BLOCK${openBlockCount(r.entry) === 1 ? '' : 's'}` +
        (r.live ? '' : ' · NO LONGER IN THE PACKAGES'),
    }));

  return [...unaudited, ...audited].slice(0, limit);
}

// ---------------------------------------------------------------------------
// --stats
// ---------------------------------------------------------------------------

export function buildStats(roster) {
  const live = roster.filter(r => r.live);
  const audited = roster.filter(r => isAudited(r.entry));
  const grades = {A: 0, B: 0, C: 0, D: 0, F: 0};
  for (const r of audited) if (Object.hasOwn(grades, r.entry.grade)) grades[r.entry.grade]++;

  const sections = {};
  for (const id of SECTION_IDS) {
    const states = {
      scored: 0,
      limited: 0,
      not_measured: 0,
      na: 0,
      unpublished: 0,
    };
    const scores = [];
    for (const r of audited) {
      const s = readSection(r.entry, id);
      if (s.state in states) states[s.state]++;
      if (s.state === 'scored' && typeof s.score === 'number')
        scores.push(s.score);
    }
    sections[id] = {
      weight: SECTION_WEIGHTS[id],
      states,
      mean: scores.length
        ? Math.round(
            (scores.reduce((a, b) => a + b, 0) / scores.length) * 100,
          ) / 100
        : null,
      n: scores.length,
    };
  }

  const dates = audited
    .map(r => r.entry.lastAudited)
    .filter(Boolean)
    .sort();
  const scores = audited
    .map(r => r.entry.score)
    .filter(n => typeof n === 'number');

  return {
    total: live.length,
    audited: audited.length,
    unaudited: live.length - audited.filter(r => r.live).length,
    percentAudited: live.length
      ? Math.round((audited.filter(r => r.live).length / live.length) * 1000) /
        10
      : 0,
    byPackage: LEDGER_PACKAGES.reduce((acc, p) => {
      const inPkg = live.filter(r => r.package === p.name);
      acc[p.name] = {
        total: inPkg.length,
        audited: inPkg.filter(r => isAudited(r.entry)).length,
      };
      return acc;
    }, {}),
    grades,
    openBlocks: audited.reduce((sum, r) => sum + openBlockCount(r.entry), 0),
    componentsWithBlocks: audited.filter(r => openBlockCount(r.entry) > 0)
      .length,
    meanScore: scores.length
      ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) /
        10
      : null,
    oldestAudit: dates[0] || null,
    newestAudit: dates[dates.length - 1] || null,
    rubricVersions: [
      ...new Set(audited.map(r => r.entry.rubricVersion).filter(Boolean)),
    ].sort(),
    orphanRows: roster.filter(r => !r.live).map(r => r.id),
    sections,
  };
}

// ---------------------------------------------------------------------------
// Small shared formatters
// ---------------------------------------------------------------------------

/** The lowest `scored` section — the one an auditor should attack next. */
export function weakestSection(entry) {
  let worst = null;
  for (const id of SECTION_IDS) {
    const s = readSection(entry, id);
    if (s.state !== 'scored' || typeof s.score !== 'number') continue;
    if (!worst || s.score < worst.score) worst = {id, score: s.score};
  }
  return worst;
}

function fmtScore(n) {
  return typeof n === 'number' ? n.toFixed(1) : '—';
}

/** Proposed commit message for a new or revised audit record. */
export function commitMessage(
  entry,
  {regression = null, ambiguous = false} = {},
) {
  const name = ambiguous
    ? `${entry.package}/${entry.component}`
    : entry.component;
  const subject =
    `scores: ${name} ${entry.grade} (${fmtScore(entry.score)}), ` +
    `rubric ${entry.rubricVersion}`;
  if (!regression) return {subject, body: ''};
  const body = [
    `Regression allowed: ${regression.reason}`,
    '',
    `Score ${fmtScore(regression.from.score)} → ${fmtScore(entry.score)}, ` +
      `open BLOCKs ${regression.from.blocks} → ${openBlockCount(entry)}.`,
  ].join('\n');
  return {subject, body};
}

/** Produce a unified diff without touching the ledger. */
function unifiedDiff(before, after, label) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'score-ledger-diff-'));
  try {
    const a = path.join(dir, 'a');
    const b = path.join(dir, 'b');
    fs.writeFileSync(a, before);
    fs.writeFileSync(b, after);
    try {
      execFileSync(
        'diff',
        ['-u', '-L', `a/${label}`, '-L', `b/${label}`, a, b],
        {
          encoding: 'utf8',
        },
      );
      return '';
    } catch (e) {
      // `diff` exits 1 when the files differ. That is the expected path.
      if (e.status === 1) return String(e.stdout);
      throw e;
    }
  } finally {
    fs.rmSync(dir, {recursive: true, force: true});
  }
}

const SCORECARD_FIELDS = new Set([
  'status',
  'score',
  'grade',
  'sections',
  'blocks',
  'distinct_defects',
  'fixes',
  'nits',
  'lastAudited',
  'rubricVersion',
  'mode',
  'commit',
  'evidence',
  'notes',
]);

const EVIDENCE_FIELDS = new Set(['label', 'path', 'note']);

/**
 * Does one `evidence` entry match the shape the sandbox's `LedgerEntry`
 * declares? Exported because the sandbox generator enforces the same shape on
 * the way out of the wiki, and one definition beats two that drift.
 */
export function isEvidenceItem(item) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
  if (typeof item.label !== 'string') return false;
  return Object.entries(item).every(
    ([k, v]) =>
      EVIDENCE_FIELDS.has(k) &&
      (v === undefined || v === null || typeof v === 'string'),
  );
}

/**
 * Does `blocks` match the declared `{count, open}` shape? A bare array reads
 * as zero open BLOCKs to `openBlockCount` and `blockList`, so it does not
 * merely break the sandbox build: it skips the open-BLOCK grade cap and blinds
 * the ratchet to every BLOCK in it.
 */
export function isBlocksShape(blocks) {
  if (!blocks || typeof blocks !== 'object' || Array.isArray(blocks))
    return false;
  return typeof blocks.count === 'number' && Array.isArray(blocks.open);
}

/**
 * Merge a scorecard into a ledger entry and validate it.
 * Unknown keys are rejected rather than silently stored — a typo in a field
 * name would otherwise produce a row that reads fine and measures nothing.
 */
export function applyScorecard(existing, scorecard, {component, pkg}) {
  fail(isObject(scorecard), 'scorecard must be an object');
  scorecard = structuredClone(scorecard);
  const unknown = Object.keys(scorecard).filter(k => !SCORECARD_FIELDS.has(k));
  if (unknown.length) {
    throw new Error(`unknown scorecard field(s): ${unknown.join(', ')}`);
  }
  const next = {
    component,
    package: (existing && existing.package) || pkg,
    status: 'audited',
    score: null,
    grade: null,
    sections: {},
    blocks: {count: 0, open: []},
    distinct_defects: null,
    fixes: null,
    nits: null,
    lastAudited: null,
    rubricVersion: null,
    mode: null,
    commit: null,
    evidence: [],
    ...(existing ? structuredClone(existing) : {}),
    ...scorecard,
  };
  if (!next.package)
    throw new Error(`${component}: no package — pass --package`);
  // Checked before the grade, because a bare array (the shape a scorecard
  // naturally takes if you think of blocks as a list) reads as zero open
  // BLOCKs to `openBlockCount`. Left unchecked it does three things at once:
  // the open-BLOCK grade cap never applies, the ratchet sees no BLOCKs to
  // compare, and the sandbox inlines a literal tsc rejects, which breaks
  // every Sandbox build, each pull request's preview included (#5033).
  if (!isBlocksShape(next.blocks)) {
    throw new Error(
      `${component}: blocks must be {count, open: [...]} — a bare array reads as ` +
        'zero open BLOCKs, which skips the grade cap and blinds the ratchet',
    );
  }
  if (next.status !== 'audited') {
    throw new Error(
      `${component}: the ledger holds audited components only — an unaudited component ` +
        'simply has no row. Remove the entry instead.',
    );
  }
  if (typeof next.score !== 'number') {
    throw new Error(`${component}: an audited entry needs a numeric score`);
  }
  const expected = gradeFor(next.score, openBlockCount(next));
  // `grade` is derived from `score`, so it must never be inherited across a
  // re-record: a scorecard that lowers the score without restating the grade
  // would otherwise carry the old letter forward and fail as a contradiction.
  if (!('grade' in scorecard)) next.grade = null;
  if (!next.grade) next.grade = expected;
  if (next.grade !== expected) {
    throw new Error(
      `${component}: grade ${next.grade} contradicts score ${next.score} with ` +
        `${openBlockCount(next)} open BLOCK(s) — expected ${expected} ` +
        '(any open BLOCK caps the grade at C)',
    );
  }
  if (!next.rubricVersion)
    throw new Error(`${component}: rubricVersion is required`);
  if (!next.lastAudited)
    throw new Error(`${component}: lastAudited is required`);
  const mode = auditModePolicy(next.mode);
  if (!mode) {
    throw new Error(
      `${component}: mode must be N (Night Watch), O (grading), P (promotion), ` +
        'or R (review)',
    );
  }
  next.mode = mode.code;
  for (const [id, section] of Object.entries(next.sections || {})) {
    if (!Object.hasOwn(SECTION_WEIGHTS, id) || !isObject(section)) {
      throw new Error(`${component}: unknown section id "${id}"`);
    }
    if (section.state && !SECTION_STATES.includes(section.state)) {
      throw new Error(`${component}: unknown section state "${section.state}"`);
    }
    if (section.weight === undefined) section.weight = SECTION_WEIGHTS[id];
    if (section.state === undefined) section.state = 'not_measured';
    if (section.score === undefined) section.score = null;
  }
  for (const b of blockList(next)) {
    if (!b || typeof b.id !== 'string' || typeof b.summary !== 'string') {
      throw new Error(
        `${component}: every BLOCK needs {id, summary} (issue optional)`,
      );
    }
    if (
      b.issue !== undefined &&
      b.issue !== null &&
      !Number.isInteger(b.issue)
    ) {
      throw new Error(
        `${component}: BLOCK ${b.id} issue must be an integer or null`,
      );
    }
    if (b.issue === undefined) b.issue = null;
  }
  if (blockList(next).length > openBlockCount(next)) {
    throw new Error(
      `${component}: ${blockList(next).length} BLOCKs listed but blocks.count is ` +
        `${openBlockCount(next)}`,
    );
  }
  // The sandbox inlines this row into a typed literal at build time, so a bad
  // shape here is not one broken row: it breaks the Sandbox build for every
  // open PR at once, with no commit responsible (#4924).
  if (!Array.isArray(next.evidence) || !next.evidence.every(isEvidenceItem)) {
    throw new Error(
      `${component}: evidence must be an array of {label, path?, note?} objects — ` +
        'a bare string is the shape that reds every build in the repo',
    );
  }
  return validateEntry(next, {allowUnpublished: false});
}

async function cmdQueue(args) {
  return withLedger(args, (ledger, roster) => {
    const limit = flagValue(args.limit) ? Number(args.limit) : 5;
    const queue = buildQueue(roster, limit);
    if (args.json) {
      console.log(JSON.stringify(queue, null, 2));
      return 0;
    }
    console.log(`Audit queue — next ${queue.length}:`);
    for (const [i, e] of queue.entries()) {
      console.log(
        `  ${String(i + 1).padStart(2)}. ${e.component} (${e.package}) — ${e.why}`,
      );
    }
    return 0;
  });
}

async function cmdStats(args) {
  return withLedger(args, (ledger, roster) => {
    const stats = buildStats(roster);
    if (args.json) {
      console.log(JSON.stringify(stats, null, 2));
      return 0;
    }
    const g = stats.grades;
    console.log(
      `Component score ledger — v${ledger.ledgerVersion}, current rubric v${ledger.rubricVersion}`,
    );
    console.log('');
    console.log(
      `  Components:    ${stats.total}  (${stats.audited} audited, ${stats.unaudited} unaudited — ${stats.percentAudited}%)`,
    );
    console.log(
      '                 ' +
        LEDGER_PACKAGE_NAMES.map(
          name =>
            `${name} ${stats.byPackage[name].audited}/${stats.byPackage[name].total}`,
        ).join(' · '),
    );
    console.log(
      `  Grades:        A ${g.A} · B ${g.B} · C ${g.C} · D ${g.D} · F ${g.F}`,
    );
    console.log(`  Mean score:    ${fmtScore(stats.meanScore)} (audited only)`);
    console.log(
      `  Open BLOCKs:   ${stats.openBlocks} across ${stats.componentsWithBlocks} components`,
    );
    console.log(
      `  Audit dates:   oldest ${stats.oldestAudit || '—'} · newest ${stats.newestAudit || '—'}`,
    );
    console.log(`  Rubric vers.:  ${stats.rubricVersions.join(', ') || '—'}`);
    if (stats.orphanRows.length) {
      console.log(
        `  Orphan rows:   ${stats.orphanRows.join(', ')} (no live component)`,
      );
    }
    console.log('');
    console.log('  Sections (audited rows only)');
    for (const id of SECTION_IDS) {
      const s = stats.sections[id];
      const st = s.states;
      console.log(
        `    ${SECTION_TITLES[id].padEnd(38)} w${String(s.weight).padStart(2)}  ` +
          `mean ${s.mean === null ? '   —' : s.mean.toFixed(2)} (n=${s.n})  ` +
          `scored ${st.scored} · limited ${st.limited} · not_measured ${st.not_measured} · ` +
          `na ${st.na} · unpublished ${st.unpublished}`,
      );
    }
    return 0;
  });
}

function validateBlock(block, label) {
  fail(isObject(block) && hasText(block.id) && hasText(block.summary), `${label}: invalid BLOCK`);
  fail(block.issue == null || (Number.isInteger(block.issue) && block.issue > 0), `${label}: invalid issue number`);
  for (const field of ['section', 'evidence']) {
    fail(block[field] == null || typeof block[field] === 'string', `${label}: ${field} must be a string`);
  }
}

function validateEntry(entry, {allowUnpublished = true} = {}) {
  fail(isObject(entry), 'component ledger entry must be an object');
  const id = entryId(entry);
  fail(typeof entry.component === 'string' && /^[A-Z][A-Za-z0-9]*$/.test(entry.component), `${id}: invalid component name`);
  fail(typeof entry.package === 'string' && /^[a-z][a-z0-9-]*$/.test(entry.package), `${id}: invalid package`);
  fail(entry.status === 'audited', `${id}: ledger rows must be audited`);
  const validScore = typeof entry.score === 'number' && Number.isFinite(entry.score)
    && entry.score >= 0 && entry.score <= 100;
  fail(validScore || (allowUnpublished && entry.score === null), `${id}: score must be a number between 0 and 100`);
  fail(isBlocksShape(entry.blocks), `${id}: blocks must be {count, open}`);
  const {count, open} = entry.blocks;
  fail(Number.isInteger(count) && count >= 0 && open.length <= count, `${id}: invalid open BLOCK count`);
  for (const block of open) validateBlock(block, id);
  fail((allowUnpublished && entry.grade === null) || entry.grade === gradeFor(entry.score, count), `${id}: grade contradicts score and open BLOCK count`);
  fail(isObject(entry.sections), `${id}: sections must be an object`);
  for (const [sectionId, section] of Object.entries(entry.sections)) {
    const label = `${id}: section ${sectionId}`;
    fail(Object.hasOwn(SECTION_WEIGHTS, sectionId) && isObject(section), `${label} is invalid`);
    fail((allowUnpublished && section.weight === undefined) || section.weight === SECTION_WEIGHTS[sectionId], `${label} weight must be ${SECTION_WEIGHTS[sectionId]}`);
    fail(SECTION_STATES.includes(section.state), `${label} has an invalid state`);
    const numeric = typeof section.score === 'number' && Number.isFinite(section.score)
      && section.score >= 0 && section.score <= 5;
    fail(numeric || section.score === null, `${label} score must be null or between 0 and 5`);
    fail(section.state !== 'scored' || numeric, `${label} needs a score`);
    if (section.blocks !== undefined) {
      fail(Array.isArray(section.blocks), `${label} blocks must be an array`);
      for (const block of section.blocks) validateBlock(block, label);
    }
    for (const field of ['note', 'changedFrom']) {
      fail(section[field] == null || typeof section[field] === 'string', `${label}: ${field} must be a string`);
    }
  }

  for (const field of ['distinct_defects', 'fixes', 'nits']) {
    fail(entry[field] == null || (Number.isInteger(entry[field]) && entry[field] >= 0),
      `${id}: ${field} must be a nonnegative integer or null`);
  }
  for (const field of ['mode', 'lastAudited', 'rubricVersion']) {
    fail((allowUnpublished && entry[field] === null) || hasText(entry[field]), `${id}: ${field} is required`);
  }
  fail(entry.commit === null || hasText(entry.commit), `${id}: commit must be a string or null`);
  if (entry.mode !== null) fail(auditModePolicy(entry.mode), `${id}: unknown audit mode`);
  if (entry.evidence !== undefined) {
    fail(Array.isArray(entry.evidence) && entry.evidence.every(isEvidenceItem), `${id}: invalid evidence`);
  }
  fail(entry.notes === undefined || typeof entry.notes === 'string', `${id}: notes must be a string`);
  if (entry.regression !== undefined) {
    const regression = entry.regression;
    fail(isObject(regression) && hasText(regression.reason) && hasText(regression.recordedAt)
      && isObject(regression.from)
      && (regression.from.score === null || (Number.isFinite(regression.from.score)
        && regression.from.score >= 0 && regression.from.score <= 100))
      && Number.isInteger(regression.from.blocks) && regression.from.blocks >= 0,
    `${id}: invalid regression provenance`);
  }
  return entry;
}

export function validateLedger(ledger) {
  fail(isObject(ledger) && Array.isArray(ledger.components), 'component ledger needs a components array');
  fail(Number.isInteger(ledger.ledgerVersion) && ledger.ledgerVersion > 0, 'component ledger needs a positive ledgerVersion');
  fail(hasText(ledger.rubricVersion) && hasText(ledger.updated), 'component ledger needs rubricVersion and updated');
  fail(ledger.about === undefined || typeof ledger.about === 'string', 'component ledger about must be a string');
  fail(ledger.caveats === undefined || (Array.isArray(ledger.caveats) && ledger.caveats.every(caveat => typeof caveat === 'string')),
    'component ledger caveats must contain strings');
  const seen = new Set();
  for (const entry of ledger.components) {
    validateEntry(entry);
    const id = entryId(entry);
    fail(!seen.has(id), `component ledger contains duplicate ${id}`);
    seen.add(id);
  }
  return ledger;
}

function parseArgs(argv) {
  const args = Object.create(null);
  const flags = new Set(['queue', 'stats', 'check', 'push', 'dry-run', 'json', 'help']);
  const values = new Set([
    'record', 'file-issues', 'package', 'repo', 'ledger', 'base-ledger', 'analysis',
    'components', 'from', 'allow-regression', 'limit',
  ]);
  for (let index = 0; index < argv.length; index++) {
    const token = argv[index];
    const key = token === '-h' ? 'help' : token.startsWith('--') ? token.slice(2) : null;
    fail(key && (flags.has(key) || values.has(key)), `unknown argument ${token}`);
    fail(!Object.hasOwn(args, key), `duplicate argument --${key}`);
    if (flags.has(key)) args[key] = true;
    else {
      const value = argv[++index];
      fail(hasText(value) && !value.startsWith('--'), `--${key} needs a value`);
      args[key] = value;
    }
  }
  return args;
}

const flagValue = value => typeof value === 'string' ? value : null;
const today = () => new Date().toISOString().slice(0, 10);

function emptyLedger() {
  return {
    ledgerVersion: 1,
    rubricVersion: 'unrecorded',
    updated: today(),
    about: 'Component audit results for the Syntrofic Vue port.',
    components: [],
  };
}

async function withLedger(args, writeResult) {
  const source = args.ledger ?? DEFAULT_LEDGER_PATH;
  if (args.ledger === undefined && !fs.existsSync(source)) {
    const ledger = emptyLedger();
    return writeResult(ledger, buildRoster(ledger));
  }
  const {ledger, error} = await loadLedger(source);
  if (!ledger) throw new Error(error);
  return writeResult(ledger, buildRoster(ledger));
}

function componentsFromArgs(args, roster) {
  if (args.components) {
    return args.components.split(',').map(name => name.trim()).filter(Boolean).map(name => {
      if (name.includes('/')) {
        const {component, pkg} = resolveOwner(name);
        return {component, package: pkg};
      }
      fail(/^[A-Z][A-Za-z0-9]*$/.test(name), `invalid component name ${name}`);
      return name;
    });
  }
  if (!args.analysis) return [];
  const analysis = JSON.parse(fs.readFileSync(args.analysis, 'utf8'));
  const known = new Set(roster.map(({component}) => component));
  const names = [analysis.newComponents, analysis.modifiedComponents].flatMap(value => {
    fail(value == null || Array.isArray(value), 'PR analysis component lists must be arrays');
    return value ?? [];
  });
  return [...new Set(names)].filter(name => known.has(name)).sort();
}

function printCheck(lines) {
  const report = lines.join('\n');
  console.log(report);
  const summary = process.env.GITHUB_STEP_SUMMARY;
  if (summary) fs.appendFileSync(summary, `${report}\n`);
}

async function cmdCheck(args) {
  const roster = listComponents();
  const components = componentsFromArgs(args, roster);
  if (!components.length) {
    console.log(args.json ? JSON.stringify({results: [], failed: false}) : 'score-ledger: no changed components to check');
    return 0;
  }

  const source = args.ledger ?? DEFAULT_LEDGER_PATH;
  const head = args.ledger || fs.existsSync(source) ? await loadLedger(source) : {ledger: emptyLedger()};
  if (!head.ledger) {
    console.error(`::warning::score-ledger: could not read the ledger (${head.error}) — skipping the check.`);
    if (args.json) console.log(JSON.stringify({results: [], failed: false, skipped: true}));
    return 0;
  }

  if (args['base-ledger']) {
    const base = await loadLedger(args['base-ledger']);
    if (base.ledger) {
      const report = runRatchet(components, base.ledger, head.ledger, roster);
      if (args.json) console.log(JSON.stringify(report, null, 2));
      else printCheck([
        '## Component score ratchet', '', '| Component | Base | Head | Verdict | Detail |', '|---|---|---|---|---|',
        ...report.results.map(result =>
          `| ${result.component} | ${fmtScore(result.baseScore)} (${result.baseBlocks} BLOCK) | ` +
          `${fmtScore(result.headScore)} (${result.headBlocks} BLOCK) | ${result.verdict} | ${result.reason.replaceAll('|', '\\|').replace(/\r?\n/g, ' ')} |`),
      ]);
      return report.failed ? 1 : 0;
    }
    console.error(`::warning::score-ledger: could not read the base ledger (${base.error}) — reporting standing only.`);
  }

  const {byId} = indexLedger(head.ledger);
  const issueRepo = source === DEFAULT_LEDGER_URL ? 'meta/astryx' : process.env[ISSUE_REPO_ENV];
  const standings = checkTargets(components, head.ledger, roster).map(target =>
    standingFor(checkLabel(target, roster), byId.get(entryId(target)), issueRepo));
  if (args.json) console.log(JSON.stringify({standings, failed: false}, null, 2));
  else {
    const audited = standings.filter(standing => standing.status === 'audited');
    if (audited.length) printCheck([
      '## Component scores — recorded baselines', '',
      '| Component | Recorded | Status |', '|---|---|---|',
      ...audited.map(standing => `| ${standing.component} | ${standing.line} | ${standing.verdict} |`),
      '', `${standings.length - audited.length} component(s) have no audit on record.`,
    ]);
    else console.log(`score-ledger: ${standings.length} component(s) touched, none with a recorded audit.`);
  }
  return 0;
}

function resolveOwner(name, pkg) {
  const id = /^(?:([a-z][a-z0-9-]*)\/)?([A-Z][A-Za-z0-9]*)$/.exec(name);
  fail(id, 'pass a component name such as core/Chat or lab/Chat');
  const [, qualifier, component] = id;
  fail(!qualifier || !pkg || qualifier === pkg, 'qualified name and --package disagree');
  const matches = resolveName(component);
  const owner = qualifier ?? pkg ?? (matches.length === 1 ? matches[0].package : undefined);
  fail(owner, matches.length > 1
    ? `${component} exists in ${matches.map(match => match.package).join(' and ')} — specify package/${component}`
    : `cannot resolve the owner for ${component} — specify package/${component}`);
  fail(LEDGER_PACKAGE_NAMES.includes(owner), `unknown component package ${owner}`);
  const live = matches.some(match => match.package === owner);
  return {component, pkg: owner, live};
}

function readLocal(target) {
  const stat = fs.lstatSync(target, {throwIfNoEntry: false});
  fail(!stat || stat.isFile(), `${target} must be a regular file`);
  return stat ? fs.readFileSync(target, 'utf8') : `${JSON.stringify(emptyLedger(), null, 2)}\n`;
}

function recordLocal(target, apply) {
  const lock = `${target}.lock`;
  const fd = fs.openSync(lock, 'wx');
  let scratch;
  try {
    const result = apply();
    if (result.text === result.raw) return result;
    scratch = fs.mkdtempSync(path.join(path.dirname(target), '.component-score-ledger-'));
    const file = path.join(scratch, LEDGER_FILENAME);
    const mode = fs.statSync(target, {throwIfNoEntry: false})?.mode ?? 0o644;
    fs.writeFileSync(file, result.text, {mode: mode & 0o777});
    fs.renameSync(file, target);
    return result;
  } finally {
    try {
      if (scratch) fs.rmSync(scratch, {recursive: true, force: true});
    } finally {
      fs.closeSync(fd);
      fs.unlinkSync(lock);
    }
  }
}

function withWriteTarget(args, operation) {
  fail(!args.ledger || !isUrl(args.ledger), 'writes require a local ledger path');
  if (!args.push) return operation(args.ledger ? path.resolve(args.ledger) : DEFAULT_LEDGER_PATH);
  fail(!args.ledger, '--push uses the configured wiki and cannot be combined with --ledger');
  const config = wikiConfiguration(WIKI_REMOTE_ENV, WIKI_BRANCH_ENV);
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'syntrofic-component-wiki-'));
  try {
    const dir = cloneWiki(path.join(scratch, 'wiki'), config);
    const target = path.join(dir, LEDGER_FILENAME);
    const publish = apply => commitAndPushLedger(dir, target, apply, {config, filename: LEDGER_FILENAME});
    return operation(target, publish, config);
  } finally {
    fs.rmSync(scratch, {recursive: true, force: true});
  }
}

function cmdRecord(args) {
  const owner = resolveOwner(args.record, args.package);
  const {component, pkg, live} = owner;
  const id = `${pkg}/${component}`;
  fail(args.from, '--record requires --from <scorecard.json|->');
  const scorecard = JSON.parse(fs.readFileSync(args.from === '-' ? 0 : args.from, 'utf8'));
  if (!live) console.error(`score-ledger: ${id} does not appear in the current component roster`);

  function apply(target) {
    const raw = readLocal(target);
    const ledger = validateLedger(JSON.parse(raw));
    const index = ledger.components.findIndex(entry => entryId(entry) === id);
    const before = ledger.components[index] ?? null;
    const after = applyScorecard(before, scorecard, {component, pkg});
    const verdict = compareEntry(id, before, after);
    const lower = before?.score != null && after.score < before.score;
    const addedBlocks = before != null && openBlockCount(after) > openBlockCount(before);
    let regression = null;
    if (verdict.verdict === 'fail' || lower || addedBlocks) {
      fail(args['allow-regression'], `${id}: ${verdict.reason} — a lower score or new BLOCK requires --allow-regression "<why>"`);
      regression = {
        reason: args['allow-regression'],
        from: {score: before.score, blocks: openBlockCount(before)},
        recordedAt: today(),
      };
      after.regression = regression;
    }
    if (index === -1) ledger.components.push(after);
    else ledger.components[index] = after;
    ledger.components.sort((a, b) => a.component.localeCompare(b.component) || a.package.localeCompare(b.package));
    if (ledger.rubricVersion === 'unrecorded') ledger.rubricVersion = after.rubricVersion;
    ledger.updated = today();
    return {
      raw, text: `${JSON.stringify(validateLedger(ledger), null, 2)}\n`, before, after,
      message: commitMessage(after, {regression, ambiguous: true}),
    };
  }

  return withWriteTarget(args, (target, publish) => {
    const applyOnce = () => apply(target);
    if (args['dry-run']) {
      const result = applyOnce();
      console.log(unifiedDiff(result.raw, result.text, LEDGER_FILENAME) || `(${LEDGER_FILENAME} is unchanged)`);
      console.log('--- commit message ---');
      console.log(result.message.subject);
      if (result.message.body) console.log(`\n${result.message.body}`);
      reportRecordWarnings(id, result);
      return 0;
    }
    const pushed = publish?.(applyOnce);
    const result = pushed ? pushed.applied : recordLocal(target, applyOnce);
    const destination = pushed ? (pushed.url ?? 'unchanged wiki') : target;
    console.log(`score-ledger: recorded ${id} — ${result.after.grade} ${fmtScore(result.after.score)} in ${destination}`);
    reportRecordWarnings(id, result);
    return 0;
  });
}

function reportRecordWarnings(id, {before, after}) {
  const unfiled = blockList(after).filter(block => !block.issue);
  if (unfiled.length && auditModePolicy(after.mode)?.filesBlockIssues) {
    console.error(`score-ledger: ${id} has open BLOCKs without issue numbers (${unfiled.map(block => block.id).join(', ')})`);
  }
  const count = openBlockCount(after);
  if (count > blockList(after).length) {
    console.error(`score-ledger: ${id} counts ${count} open BLOCKs but names ${blockList(after).length}`);
  }
  if (before && count < openBlockCount(before) && after.score === before.score
      && after.rubricVersion === before.rubricVersion) {
    console.error(`score-ledger: ${id} cleared BLOCKs without changing the score (${fmtScore(after.score)})`);
  }
}

export function issueBody(component, entry, block) {
  const section = block.section ? ` (${block.section})` : '';
  return [
    `Found by a component audit of **${component}**, mode ${entry.mode}, ` +
      `rubric **v${entry.rubricVersion}**, at commit \`${entry.commit || 'unknown'}\`.`,
    '',
    `- **Rule:** \`${block.id}\`${section} — see the [Component Audit Rubric]` +
      '(https://github.com/meta/astryx/wiki/Component-Audit-Rubric).',
    `- **Ledger row:** \`${component}\` in \`${LEDGER_FILENAME}\`, recorded ` +
      `${entry.grade} ${entry.score} with ${openBlockCount(entry)} open BLOCK(s).`,
    `- **Finding:** ${block.summary}`,
    block.evidence ? `- **Evidence:** ${block.evidence}` : null,
    block.fix ? `- **Fix:** ${block.fix}` : null,
    '', '### Closing protocol', '',
    `1. Re-run the full component audit for ${component} after the fix.`,
    '2. Include the affected states and their before/after screenshots in the PR description.',
    `3. Update the ledger and clear the BLOCK with \`node scripts/score-ledger.mjs --record ${component} --from <scorecard.json> --push\`.`,
    '4. Close the issue with a link to the PR.',
  ].filter(line => line !== null).join('\n');
}

function issueMarker(id, block) {
  const key = JSON.stringify([id, block.id, block.section ?? '', block.summary]);
  return `<!-- syntrofic-component-audit ${createHash('sha256').update(key).digest('hex')} -->`;
}

function gh(...args) {
  try {
    return execFileSync('gh', args, {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 16 * 1024 * 1024}).trim();
  } catch (error) {
    throw new Error(error.stderr?.trim() || error.message, {cause: error});
  }
}

function listAuditIssues(repo) {
  const pages = JSON.parse(gh('api', '--hostname', 'github.com', '--paginate', '--slurp',
    '--method', 'GET', `repos/${repo}/issues`, '-f', 'state=all', '-f', 'labels=hardening', '-F', 'per_page=100'));
  const byMarker = new Map();
  for (const issue of pages.flat()) {
    if (issue.pull_request) continue;
    const marker = issue.body?.match(/<!-- syntrofic-component-audit [a-f0-9]{64} -->/)?.[0];
    if (marker) byMarker.set(marker, issue);
  }
  return byMarker;
}

function createIssue(repo, title, body) {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'syntrofic-audit-issue-'));
  try {
    const bodyPath = path.join(scratch, 'body.md');
    fs.writeFileSync(bodyPath, body);
    const url = gh('issue', 'create', '--repo', `github.com/${repo}`, '--title', title, '--label', 'hardening',
      '--body-file', bodyPath);
    const number = Number(url.match(/^https:\/\/github\.com\/[^/]+\/[^/]+\/issues\/([1-9][0-9]*)$/)?.[1]);
    fail(Number.isSafeInteger(number), `could not parse the issue number from ${url}`);
    return {number, html_url: url, state: 'open'};
  } finally {
    fs.rmSync(scratch, {recursive: true, force: true});
  }
}

function reopenIssue(repo, id, block, number, knownState) {
  try {
    const slug = `github.com/${repo}`;
    const state = knownState ?? gh('issue', 'view', String(number), '--repo', slug, '--json', 'state', '--jq', '.state');
    if (state.toLowerCase() === 'closed') {
      gh('issue', 'reopen', String(number), '--repo', slug, '--comment',
        `Reopening: \`${block.id}\` is still an open BLOCK on the ${id} ledger row.`);
      console.log(`  ${block.id}: reopened #${number}`);
    }
  } catch (error) {
    console.error(`::warning::score-ledger: could not check or reopen #${number}: ${error.message}`);
  }
}

function cmdFileIssues(args) {
  const {component, pkg} = resolveOwner(args['file-issues'], args.package);
  const id = `${pkg}/${component}`;
  return withWriteTarget(args, (target, publish, config) => {
    const raw = readLocal(target);
    const entry = indexLedger(validateLedger(JSON.parse(raw))).byId.get(id);
    fail(isAudited(entry), `${id} has no audited row — record it first`);
    fail(auditModePolicy(entry.mode)?.filesBlockIssues, 'only grading (O) and promotion (P) file per-BLOCK issues');
    if (args['dry-run']) {
      for (const block of blockList(entry)) {
        if (block.issue) console.log(`  ${block.id}: already filed as #${block.issue}`);
        else console.log(`\n--- would file ---\n[audit] ${id}: ${block.summary}\n\n${issueBody(id, entry, block)}\n`);
      }
      return 0;
    }

    const wikiRepo = config?.host === 'github.com' ? `syntrofic/${config.repository}` : null;
    const repo = args.repo ?? process.env[ISSUE_REPO_ENV] ?? wikiRepo;
    fail(/^[A-Za-z0-9][A-Za-z0-9-]*\/[A-Za-z0-9][A-Za-z0-9._-]*$/.test(repo ?? ''),
      `pass --repo <owner/name> or set ${ISSUE_REPO_ENV}`);
    const linked = new Map();
    let filingError;

    function filePending(row) {
      let existing;
      try {
        for (const block of blockList(row)) {
          if (block.issue) {
            reopenIssue(repo, id, block, block.issue);
            continue;
          }
          existing ??= listAuditIssues(repo);
          const marker = issueMarker(id, block);
          const prior = existing.get(marker);
          const issue = prior ?? createIssue(repo, `[audit] ${id}: ${block.summary}`,
            `${issueBody(id, row, block)}\n\n${marker}`);
          existing.set(marker, issue);
          linked.set(marker, {id: block.id, number: issue.number});
          if (prior) reopenIssue(repo, id, block, issue.number, issue.state);
          console.log(`  ${block.id}: ${prior ? 'found' : 'filed'} #${issue.number} — ${issue.html_url}`);
        }
      } catch (error) {
        filingError = error;
      }
    }

    function stamp(fileIssues) {
      const fresh = readLocal(target);
      const ledger = validateLedger(JSON.parse(fresh));
      const row = indexLedger(ledger).byId.get(id);
      fail(isAudited(row) && auditModePolicy(row.mode)?.filesBlockIssues, `${id} no longer has a grading or promotion audit`);
      if (fileIssues) filePending(row);
      const changes = [];
      for (const block of blockList(row)) {
        const match = linked.get(issueMarker(id, block));
        if (!match || block.issue) continue;
        block.issue = match.number;
        changes.push(match);
      }
      if (changes.length) ledger.updated = today();
      return {
        raw: fresh, text: changes.length ? `${JSON.stringify(validateLedger(ledger), null, 2)}\n` : fresh,
        message: {subject: `scores: ${id} — link audit issues (${changes.map(link => `${link.id} #${link.number}`).join(', ')})`},
      };
    }

    try {
      if (publish) {
        filePending(entry);
        if (linked.size) {
          const result = publish(() => stamp(false));
          if (result.url) console.log(`  wiki: ${result.url}`);
        }
      } else recordLocal(target, () => stamp(true));
    } catch (error) {
      if (linked.size) console.error(`score-ledger: issues ${[...linked.values()].map(link => `#${link.number}`).join(', ')} exist but could not be recorded`);
      throw error;
    }
    if (filingError) throw filingError;
    return 0;
  });
}

async function main(argv) {
  const args = parseArgs(argv);
  if (args.help) {
    console.log(USAGE);
    return 0;
  }
  const subcommands = [args.queue, args.stats, args.check, args.record, args['file-issues']].filter(Boolean);
  if (!subcommands.length) {
    console.log(USAGE);
    return 1;
  }
  fail(subcommands.length === 1, 'choose one of --queue, --stats, --check, --record, or --file-issues');
  fail(!args.limit || (args.queue && /^[1-9][0-9]*$/.test(args.limit) && Number.isSafeInteger(Number(args.limit))),
    '--limit must be a positive integer for --queue');
  fail(args.check || (!args['base-ledger'] && !args.components && !args.analysis), 'check options require --check');
  fail(!args.components || !args.analysis, 'choose --components or --analysis');
  fail(args.record || (!args.from && !args['allow-regression']), 'scorecard options require --record');
  fail(args['file-issues'] || !args.repo, '--repo requires --file-issues');
  const writes = args.record || args['file-issues'];
  fail(writes || (!args.push && !args.package && !args['dry-run']), 'write options require --record or --file-issues');
  fail(!writes || !args.json, '--json applies to queue, statistics and check');
  if (args.check) return cmdCheck(args);
  if (args.record) return cmdRecord(args);
  if (args['file-issues']) return cmdFileIssues(args);
  return args.queue ? cmdQueue(args) : cmdStats(args);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main(process.argv.slice(2)).then(
    code => {process.exitCode = code;},
    error => {
      console.error(`score-ledger: ${error.message}`);
      process.exitCode = 1;
    },
  );
}
