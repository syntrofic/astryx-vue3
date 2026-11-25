// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Template score-ledger schema, historical seed, and audit prompt.
 * @input Recoverable merge-commit score claims plus the wiki template rubric.
 * @output Versioned template ledger and executable audit-recording prompt.
 * @position Shared schema for the packaged template ledger and local scorecard CLI.
 *
 * SYNC: Keep this schema aligned with scripts/template-score-ledger.mjs.
 *
 * The page checks the expected wiki copy at runtime and falls back to this
 * bundled seed, matching the component page's live-ledger behavior without
 * claiming the still-unpublished wiki file is canonical. The seed preserves
 * only explicitly published details and remains historical until re-audited.
 */

import templateLedgerSnapshot from './templateLedgerSeed.generated.json';

export const TEMPLATE_LEDGER_URL =
  'https://raw.githubusercontent.com/wiki/meta/astryx/template-scores.json';

export const TEMPLATE_LEDGER_FETCH_TIMEOUT_MS = 10_000;

export const TEMPLATE_RUBRIC_URL =
  'https://github.com/meta/astryx/wiki/Contributing-Templates#template-grading-rubric';

export type TemplateAuditGrade = 'A' | 'B' | 'C' | 'D' | 'F';

export type TemplateAuditCategoryId =
  | 'component_purity'
  | 'icon_purity'
  | 'custom_css'
  | 'layout_structure'
  | 'doc_metadata'
  | 'image_handling'
  | 'code_quality';

export type TemplateAuditCategoryStatus =
  'published' | 'inferred' | 'intermediate' | 'unresolved';

export interface TemplateAuditCategory {
  score: number | null;
  status: TemplateAuditCategoryStatus;
  note?: string;
}

export interface TemplateAuditEvidence {
  label: string;
  href?: string;
}

export interface TemplateAudit {
  id: string;
  score: number;
  /** Grade derived from the current template-rubric thresholds. */
  grade: TemplateAuditGrade;
  /** Grade wording in the historical record, when it differs. */
  recordedGrade?: string;
  status: 'historical' | 'current';
  lastAudited: string;
  commit: string;
  pr?: number;
  rubricVersion: string;
  categories: Partial<Record<TemplateAuditCategoryId, TemplateAuditCategory>>;
  findings: string[];
  topFixes: string[];
  evidence: TemplateAuditEvidence[];
  notes: string;
}

export interface TemplateAuditLedger {
  ledgerVersion: number;
  rubricVersion: string;
  updated: string;
  about?: string;
  caveats?: string[];
  /** Absence from this collection is the only meaning of "not audited". */
  templates: TemplateAudit[];
}

export const TEMPLATE_AUDIT_CATEGORIES: ReadonlyArray<{
  id: TemplateAuditCategoryId;
  title: string;
  max: number;
}> = [
  {id: 'component_purity', title: 'Astryx component purity', max: 30},
  {id: 'icon_purity', title: 'Icon purity', max: 15},
  {id: 'custom_css', title: 'Custom CSS', max: 15},
  {id: 'layout_structure', title: 'Layout & structure', max: 15},
  {id: 'doc_metadata', title: 'Doc metadata', max: 10},
  {id: 'image_handling', title: 'Image handling', max: 5},
  {id: 'code_quality', title: 'Code quality', max: 10},
];

export function templateGrade(score: number): TemplateAuditGrade {
  if (score >= 90) {
    return 'A';
  }
  if (score >= 75) {
    return 'B';
  }
  if (score >= 60) {
    return 'C';
  }
  if (score >= 40) {
    return 'D';
  }
  return 'F';
}

const seed: unknown = templateLedgerSnapshot;
if (!isTemplateAuditLedger(seed)) throw new Error('Invalid bundled template audit ledger');
export const templateLedgerSeed = seed;

export function templateAuditsById(
  ledger: TemplateAuditLedger | null,
): Record<string, TemplateAudit> {
  return Object.fromEntries(
    (ledger?.templates ?? []).map(audit => [audit.id, audit]),
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value != null && !Array.isArray(value);
}

function isOptionalString(value: unknown): boolean {
  return value == null || typeof value === 'string';
}

function isTemplateAuditCategory(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }
  const score = value.score;
  return (
    (score == null || (typeof score === 'number' && Number.isFinite(score))) &&
    ['published', 'inferred', 'intermediate', 'unresolved'].includes(
      String(value.status),
    ) &&
    isOptionalString(value.note)
  );
}

function isTemplateAudit(value: unknown): value is TemplateAudit {
  if (!isRecord(value) || !isRecord(value.categories)) {
    return false;
  }

  const score = value.score;
  const evidence = value.evidence;
  return (
    typeof value.id === 'string' &&
    /^(page|block)\/[^/]+$/.test(value.id) &&
    typeof score === 'number' &&
    Number.isFinite(score) &&
    score >= 0 &&
    score <= 100 &&
    value.grade === templateGrade(score) &&
    ['A', 'B', 'C', 'D', 'F'].includes(String(value.grade)) &&
    ['historical', 'current'].includes(String(value.status)) &&
    typeof value.lastAudited === 'string' &&
    typeof value.commit === 'string' &&
    typeof value.rubricVersion === 'string' &&
    isOptionalString(value.recordedGrade) &&
    (value.pr == null ||
      (typeof value.pr === 'number' && Number.isInteger(value.pr))) &&
    Object.values(value.categories).every(isTemplateAuditCategory) &&
    Array.isArray(value.findings) &&
    value.findings.every(finding => typeof finding === 'string') &&
    Array.isArray(value.topFixes) &&
    value.topFixes.every(fix => typeof fix === 'string') &&
    Array.isArray(evidence) &&
    evidence.every(
      item =>
        isRecord(item) &&
        typeof item.label === 'string' &&
        isOptionalString(item.href),
    ) &&
    typeof value.notes === 'string'
  );
}

export function isTemplateAuditLedger(
  value: unknown,
): value is TemplateAuditLedger {
  if (!isRecord(value) || !Array.isArray(value.templates)) {
    return false;
  }

  const audits = value.templates;
  if (!audits.every(isTemplateAudit)) {
    return false;
  }
  const ids = audits.map(audit => audit.id);
  return (
    typeof value.ledgerVersion === 'number' &&
    Number.isInteger(value.ledgerVersion) &&
    typeof value.rubricVersion === 'string' &&
    typeof value.updated === 'string' &&
    isOptionalString(value.about) &&
    (value.caveats == null ||
      (Array.isArray(value.caveats) &&
        value.caveats.every(caveat => typeof caveat === 'string'))) &&
    new Set(ids).size === ids.length
  );
}

export interface TemplateAuditPromptInput {
  id: string;
  name: string;
  type: 'Page' | 'Block';
  codePath: string;
  docPath: string;
  sourcePath?: string;
}

export function templateAuditPrompt({
  id,
  name,
  type,
  codePath,
  docPath,
  sourcePath,
}: TemplateAuditPromptInput): string {
  return `Audit the Syntrofic ${type.toLowerCase()} template "${name}" against the Astryx Template Grading Rubric:
${TEMPLATE_RUBRIC_URL}

Grade the current Vue template at HEAD.

Source: ${sourcePath ?? codePath}
Astryx reference source: ${codePath}
Astryx metadata: ${docPath}

Work all seven rubric categories and use the rubric's grading output format. Inspect the rendered template in a real browser, capture the relevant states in light and dark, and include responsive viewport coverage for page templates. Cite exact file locations for every deduction. Do not infer unpublished evidence or award points for anything you did not measure.

Return the complete scorecard, detailed findings, screenshot-test evidence, and the top three fixes. Save the raw scorecard JSON to a file without the ledger-managed id or status fields. Then record it with:

node scripts/template-score-ledger.mjs --record ${id} --from <scorecard.json>`;
}
