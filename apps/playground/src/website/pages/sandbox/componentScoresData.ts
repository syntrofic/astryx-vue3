// Copyright (c) Meta Platforms, Inc. and affiliates.
import {rosterByPackage} from './componentScoresRoster';

export const repo = 'meta/astryx';
export const ledgerUrl = 'https://raw.githubusercontent.com/wiki/meta/astryx/component-scores.json';
export const rubricUrl = 'https://github.com/meta/astryx/wiki/Component-Audit-Rubric';
export const ledgerFetchTimeout = 10_000;

export interface LedgerBlock {
  /** Rubric rule id, e.g. `A8` or `T6`. */
  id: string;
  summary: string;
  section?: string;
  evidence?: string;
  /** The `hardening` issue filed for this BLOCK, or null if none is filed. */
  issue: number | null;
}

export interface LedgerSection {
  score: number | null;
  weight: number;
  state: 'scored' | 'limited' | 'not_measured' | 'na' | 'unpublished';
  note?: string | null;
  /** Why this section's score changed from an earlier draft of the same audit. */
  changedFrom?: string | null;
  blocks?: LedgerBlock[];
}

export interface LedgerEntry {
  component: string;
  package: string;
  status: 'audited';
  score: number | null;
  grade: 'A' | 'B' | 'C' | 'D' | 'F' | null;
  sections: Record<string, LedgerSection>;
  blocks: {count: number; open: LedgerBlock[]};
  distinct_defects: number | null;
  fixes: number | null;
  nits: number | null;
  lastAudited: string | null;
  rubricVersion: string | null;
  mode: string | null;
  commit: string | null;
  evidence?: Array<{label: string; path?: string; note?: string}>;
  notes?: string;
  /** Set when a re-audit scored lower than the row it replaced, or when it
   *  records a BLOCK the previous passes missed — why the drop is not a new
   *  defect, and what it was before. */
  regression?: {
    reason: string;
    from: {score: number | null; blocks: number};
    recordedAt: string;
  };
}

export interface Ledger {
  ledgerVersion: number;
  rubricVersion: string;
  updated: string;
  about?: string;
  caveats?: string[];
  components: LedgerEntry[];
}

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

export const AUDIT_PROMPT = `Audit the Syntrofic Vue component <Component> in <AuditMode: N|O|P|R> mode against the Astryx Component Audit Rubric:
https://github.com/meta/astryx/wiki/Component-Audit-Rubric

Preserve the selected mode. Assemble the applicable authority before applying
the rubric procedure, in this order:

1. start from the nearest current component contract and every applicable current
   public module contract;
2. follow their applicable links to current family and design requirements;
3. follow referenced current architecture and system decisions, and apply
   applicable objective standards; then
4. apply the rubric procedure last, mapping each applicable requirement to one
   section and one evidence result.

Follow only links needed for this component; do not scan global authority first.
Only records with \`authority: current\` are policy. If a component or module
contract is missing or incomplete, continue from the other applicable current
authority and checkable evidence. You may prepare a draft observational contract
using the existing template and approval flow, but it is optional context, never
policy, and never clears a finding or blocks grading. A backfill is observational
only: it may describe verified shipped behavior, but it must not add, improve,
remove, reinterpret, or otherwise change product meaning.

A conflict between current records, or any question requiring new API meaning or
shape, defaults, compatibility or migration promises, ownership boundaries, or
subjective design judgment, stops remediation and routes to the owning human.
Do not use local implementation or a draft to settle it.

In N, O, and P, grade the whole component, not a diff. Work every section, cite
the rule id for each finding (A8, T6, P2 …), and build a closed inventory from
public exports and types, documented concepts and variants, publicly reachable
states and transitions, and reachable implementation branches. Map each row to
source, existing tests, consumer docs, rendered evidence, applicable current
authority or objective standards, and any conflict or gap. Capture every visible
state in light and dark by driving a real browser against Storybook. If required
evidence is unavailable, use the rubric's \`not_measured\` behavior; never guess
or score it zero. In R, judge the pull-request change and report findings on that
change rather than grading inherited component debt.

Mode lifecycle:

- N — Night Watch: record only the post-fix ledger result and file no ordinary
  per-finding issues. You may batch only tests, stable visual coverage, doc-drift
  fixes, and implementation fixes whose required outcome is already settled by
  current authority or an objective standard. Before any behavior remediation,
  load and follow Matt Pocock's pinned public TDD skill:
  https://github.com/mattpocock/skills/blob/6654f6b60cd9d5be8b54c6fafe44346dabeb3b76/skills/engineering/tdd/SKILL.md
  Prove red before production changes and implement one minimal vertical slice
  through an established public seam. Every Night Watch PR remains
  manual-review-only until \`spec:AST-029\` is \`phase: shipped\` and a trusted
  exact-head eligibility check is active. Do not enable auto-merge.
- O — grading: record the audit, then file one issue per open BLOCK.
- P — promotion: apply the promotion rider, record the audit, then file one issue
  per open BLOCK.
- R — review: put findings on the pull request or in its review. File no ordinary
  per-BLOCK issues and do not apply the whole-component ledger lifecycle.

Keep audit data with its existing owner. The wiki ledger stores current post-fix
scores and unresolved findings. The pull request stores the run's reviewable
evidence. The trusted exact-head report belongs in trusted PR/check metadata.
Component and module specs store durable product behavior only; do not put audit
scores, run inventories, screenshots, findings, or eligibility data in them.

Authority changes invalidate linked affected scores on the existing scale: a
component or module change invalidates that component, and an applicable family
or global-authority change invalidates every linked component. Do not bump the
rubric version unless scoring methodology, weights, severities, or evidence
treatment changes.

For N, O, and P, record the selected mode per the rubric's "Recording an audit"
section:

  node scripts/score-ledger.mjs --record <package>/<Component> --from <scorecard.json>

For N, include this versioned machine-readable eligibility report in the audit
output even though it is not yet a trusted status input:

  {
    "schemaVersion": 1,
    "component": "<Component>",
    "package": "<package>",
    "auditMode": "N",
    "rubricVersion": "<version>",
    "heads": {"repository": "<sha>", "componentContract": "<sha-or-null>"},
    "inventory": {"closed": false, "gaps": []},
    "unresolvedGaps": {"objective": [], "manual": []},
    "remediations": [
      {"ruleId": "<id>", "beforeEvidence": [], "afterEvidence": []}
    ],
    "approvals": [{"name": "<approval>", "state": "<state>"}],
    "checks": [{"name": "<check>", "state": "<state>"}],
    "eligibility": {"eligible": false, "reasons": []}
  }

Fail closed: missing, stale, inconsistent, or unresolved evidence keeps
\`eligibility.eligible\` false and the PR open for human review. This report does
not activate auto-merge or create an \`audit-eligibility\` status.

Only record what you actually measured.`;

export interface ScoreRow extends Record<string, unknown> {
  id: string;
  component: string;
  package: string;
  audited: boolean;
  score: number | null;
  grade: string | null;
  lastAudited: string | null;
  rubricVersion: string | null;
  weakest: string | null;
  entry: LedgerEntry | null;
}

const roster = Object.entries(rosterByPackage).flatMap(([pkg, names]) =>
  names.map(component => ({id: pkg + '/' + component, component, package: pkg})),
).sort((a, b) => a.component.localeCompare(b.component) || a.package.localeCompare(b.package));

export const packageOptions = Object.keys(rosterByPackage).sort().map(pkg => ({
  value: pkg, label: pkg.charAt(0).toUpperCase() + pkg.slice(1),
}));

const sectionTitles: Record<string, string> = SECTION_TITLES;
const sectionWeights: Record<string, number> = SECTION_WEIGHTS;

function weakestSection(entry: LedgerEntry) {
  let weakest: {id: string; score: number} | undefined;
  for (const [id, section] of Object.entries(entry.sections ?? {})) {
    if (section.state !== 'scored' || typeof section.score !== 'number') continue;
    if (weakest === undefined || section.score < weakest.score) weakest = {id, score: section.score};
  }
  return weakest ? `${sectionTitles[weakest.id] ?? weakest.id} (${weakest.score}/5)` : null;
}

export function buildRows(ledger: Ledger | null): ScoreRow[] {
  const entries = new Map<string, LedgerEntry>(ledger?.components.map(entry => [entry.package + '/' + entry.component, entry]));
  return roster.map(item => {
    const entry = entries.get(item.id) ?? null;
    return {
      ...item, entry, audited: entry !== null, score: entry?.score ?? null, grade: entry?.grade ?? null,
      lastAudited: entry?.lastAudited ?? null, rubricVersion: entry?.rubricVersion ?? null,
      weakest: entry ? weakestSection(entry) : null,
    };
  });
}

export const gradeVariants = {A: 'success', B: 'success', C: 'warning', D: 'warning', F: 'error'} as const;

export function formatAuditMode(mode: string | null) {
  const labels: Record<string, string> = {N: 'Nightly', P: 'Promotion', O: 'On-demand', R: 'Review'};
  return mode == null ? 'Not published' : labels[mode] ? mode + ' · ' + labels[mode] : mode;
}

export function readAuditSection(entry: LedgerEntry, id: string): LedgerSection {
  return entry.sections?.[id] ?? {score: null, weight: sectionWeights[id] ?? 0, state: 'not_measured'};
}

export function sectionResultLabel(section: LedgerSection) {
  const score = typeof section.score === 'number' ? section.score.toFixed(1) + ' / 5' : null;
  switch (section.state) {
    case 'scored': return score ?? 'Score unavailable';
    case 'limited': return score ? score + ' · Limited, informational only' : 'Limited, informational only';
    case 'na': return 'N/A';
    case 'unpublished': return 'Audited · breakdown unpublished';
    default: return 'Not measured';
  }
}
