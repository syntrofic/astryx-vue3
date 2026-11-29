// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Catalog metadata adapter for contrast census extraction.
 * @input `theme-editor-preview/sheet.generated.json` catalog entries
 * @output normalized renderable catalog items and validation diagnostics
 * @position The compile/preview owner already knows how to render these Vue
 *   trees. This module is the standalone catalog half of contrast extraction:
 *   it selects and names exactly what should be rendered, while
 *   `extractVueCensus` consumes the resulting HTML.
 */

import {readFileSync} from 'node:fs';

/** Load the checked-in extracted fixed-catalog metadata used by the Vue preview. */
export function loadSheetCatalog(file = new URL('./theme-editor-preview/sheet.generated.json', import.meta.url)) {
  const data = JSON.parse(readFileSync(file, 'utf8'));
  if (data.version !== '0.7.17') throw new Error(`Expected sheet catalog 0.7.17, got ${data.version}`);
  return data;
}

/**
 * Flatten sheet groups into render jobs. Overlay items are marked so the
 * renderer can draw their open layer; open-only entries are retained because
 * fixed census extraction measures open surfaces too.
 */
export function catalogRenderJobs(sheet, {includePages = true, includeOverlays = true} = {}) {
  const jobs = [];
  for (const group of sheet.groups ?? []) {
    for (const item of group.items ?? []) {
      if (!includePages && group.id === 'pages') continue;
      jobs.push({
        group: group.id,
        name: item.name,
        label: item.label ?? '',
        tree: item.tree,
        openTree: item.openTree ?? null,
        open: item.open === true,
        openable: item.openable === true,
        onlyOpen: item.onlyOpen === true,
        template: item.template ?? null,
        overlay: false,
      });
    }
  }
  // The fixed editor renders its census from a component catalog, not from
  // the visual sheet sections. `censusItems` carries the upstream catalog
  // entries that have no sheet section (currently Chat) without changing the
  // nine-section interactive sheet contract.
  for (const item of sheet.censusItems ?? []) {
    jobs.push({
      group: 'census',
      name: item.name,
      label: item.label ?? '',
      tree: item.tree,
      openTree: item.openTree ?? null,
      open: item.open === true,
      openable: item.openable === true,
      onlyOpen: item.onlyOpen === true,
      template: item.template ?? null,
      overlay: false,
    });
  }
  if (includeOverlays) {
    for (const item of sheet.overlaySection ?? []) {
      jobs.push({
        group: 'overlays', name: item.name, label: item.label ?? '', tree: item.tree,
        openTree: item.openTree ?? null, open: item.open === true, openable: item.openable === true,
        onlyOpen: item.onlyOpen === true, template: item.template ?? null, overlay: true,
      });
    }
  }
  return jobs;
}

/**
 * The jobs the contrast census renders. The fixed census extraction reads the
 * upstream component catalog (`catalogItems`: every component at its doc
 * defaults, once per visual prop value at cap 24, plus mobile layouts) and
 * the sample page — never the visual showcase sheet, whose cap-12 variants
 * and parent-wrapped samples exist for people browsing the editor, and whose
 * template pages the fixed census does not render. `censusItems` carries that
 * upstream catalog byte-for-byte; the sample app in the pages group is the
 * byte-identical sample page tree.
 */
export function censusRenderJobs(sheet) {
  const jobs = [];
  for (const item of sheet.censusItems ?? []) {
    jobs.push({
      group: 'census',
      name: item.name,
      label: item.label ?? '',
      tree: item.tree,
      openTree: item.openTree ?? null,
      open: item.open === true,
      openable: item.openable === true,
      onlyOpen: item.onlyOpen === true,
      template: item.template ?? null,
      overlay: false,
    });
  }
  for (const group of sheet.groups ?? []) {
    if (group.id !== 'pages') continue;
    for (const item of group.items ?? []) {
      if (item.name !== 'Sample app') continue;
      jobs.push({
        group: 'pages',
        name: item.name,
        label: item.label ?? '',
        tree: item.tree,
        openTree: item.openTree ?? null,
        open: item.open === true,
        openable: item.openable === true,
        onlyOpen: item.onlyOpen === true,
        template: item.template ?? null,
        overlay: false,
      });
    }
  }
  return jobs;
}

/** Validate that render jobs carry the minimum metadata census extraction needs. */
export function catalogRenderJobProblems(jobs) {
  const problems = [];
  const seen = new Set();
  for (const [index, job] of (jobs ?? []).entries()) {
    if (!job.name) problems.push(`catalog job ${index} has no component name`);
    if (!job.tree && !job.openTree && !job.template) problems.push(`catalog job ${job.name ?? index} has no tree or template`);
    // Repeated component/label rows are deliberate catalog renders: they carry
    // different trees or open-layer state. They are not validation failures.
    seen.add(`${job.group}|${job.name}|${job.label}`);
  }
  return problems;
}

/** Compact census-provenance summary for compile JSON/debug output. */
export function catalogSummary(sheet) {
  const jobs = catalogRenderJobs(sheet);
  return {
    version: sheet.version,
    groups: Object.fromEntries((sheet.groups ?? []).map(group => [group.id, group.items?.length ?? 0])),
    censusItems: sheet.censusItems?.length ?? 0,
    overlayItems: sheet.overlaySection?.length ?? 0,
    renderJobs: jobs.length,
    problems: catalogRenderJobProblems(jobs),
  };
}
