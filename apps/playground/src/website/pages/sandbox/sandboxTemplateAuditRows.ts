// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from the Astryx Sandbox template audit roster (MIT).
import type {BadgeVariant} from '@syntrofic/core';
import {TEMPLATES} from '../../data/templates';
import {PORTED_TEMPLATES} from '../../data/portedTemplates';
import {sandboxTemplatePreviewPath} from '../../router';
import {getSandboxBlock, officialSandboxBlockUrl, sandboxBlocks} from './sandboxBlocks';
import {TEMPLATE_AUDIT_CATEGORIES, templateAuditsById, templateAuditPrompt,
  type TemplateAudit, type TemplateAuditCategoryStatus, type TemplateAuditGrade, type TemplateAuditLedger,
  type TemplateAuditPromptInput} from './sandboxTemplateAuditLedger';

export interface AuditRow extends Record<string, unknown>, TemplateAuditPromptInput {
  description: string;
  href: string;
  component: string;
  isShowcase: boolean;
  audit: TemplateAudit | null;
  audited: boolean;
  isLocalAudit: boolean;
  grade: TemplateAuditGrade | 'TBD';
  score: number | null;
  weakest: string | null;
  lastAudited: string | null;
}
type RosterEntry = TemplateAuditPromptInput & Pick<AuditRow, 'description' | 'href' | 'component' | 'isShowcase'>;
export const gradeVariant: Record<TemplateAuditGrade, BadgeVariant> = {
  A: 'success', B: 'success', C: 'warning', D: 'warning', F: 'error',
};
export const statusBadges: Record<TemplateAuditCategoryStatus, [label: string, variant: BadgeVariant]> = {
  published: ['Published', 'success'], inferred: ['Inferred', 'info'],
  intermediate: ['Intermediate', 'warning'], unresolved: ['Unresolved', 'neutral'],
};
const official = 'https://astryx.atmeta.com/sandbox/templates/';
const roster: RosterEntry[] = [
  ...TEMPLATES.map(template => ({
    id: 'page/' + template.id, name: template.name, description: template.description,
    href: PORTED_TEMPLATES[template.id] ? `#${sandboxTemplatePreviewPath(template.id)}` : official + template.id + '/',
    type: 'Page' as const, component: 'n/a', isShowcase: false,
    sourcePath: PORTED_TEMPLATES[template.id]?.sourcePath,
    codePath: `packages/cli/assets/templates/pages/${template.id}/page.tsx`,
    docPath: `packages/cli/assets/templates/pages/${template.id}/template.doc.mjs`,
  })),
  ...sandboxBlocks.map(block => ({
    id: 'block/' + block.slug, name: block.name, description: block.description,
    href: getSandboxBlock(block.slug) ? `#${sandboxTemplatePreviewPath(block.slug)}` : officialSandboxBlockUrl(block.slug),
    type: 'Block' as const, component: block.component, isShowcase: block.isShowcase,
    sourcePath: getSandboxBlock(block.slug)
      ? `apps/playground/src/website/pages/sandbox/blocks/${block.component}/${block.slug}.vue` : undefined,
    codePath: `packages/cli/assets/templates/blocks/components/${block.component}/${block.slug}.tsx`,
    docPath: `packages/cli/assets/templates/blocks/components/${block.component}/${block.slug}.doc.mjs`,
  })),
];
function weakestCategory(audit: TemplateAudit | null): string | null {
  let weakest: {label: string; ratio: number} | undefined;
  for (const definition of TEMPLATE_AUDIT_CATEGORIES) {
    const category = audit?.categories[definition.id];
    if (typeof category?.score !== 'number' || !['published', 'inferred'].includes(category.status)) continue;
    const ratio = category.score / definition.max;
    if (!weakest || ratio < weakest.ratio) weakest = {ratio, label: `${definition.title} (${category.score}/${definition.max})`};
  }
  return weakest?.label ?? null;
}
export function buildAuditRows(ledger: TemplateAuditLedger, isLocalLedger = false): AuditRow[] {
  const audits = templateAuditsById(ledger);
  return roster.map(entry => {
    const audit = audits[entry.id] ?? null;
    return {...entry, audit, audited: audit != null, isLocalAudit: isLocalLedger && audit?.status === 'current',
      grade: audit?.grade ?? 'TBD', score: audit?.score ?? null,
      weakest: weakestCategory(audit), lastAudited: audit?.lastAudited ?? null};
  }).sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
}
export function auditPrompt(row: AuditRow): string {
  return templateAuditPrompt(row);
}
export function auditSourceUrl(path: string, commit: string): string {
  return 'https://github.com/meta/astryx/blob/' + encodeURIComponent(commit) + '/' + path;
}
export function evidenceUrl(value: string | undefined): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined;
  } catch {
    return undefined;
  }
}
