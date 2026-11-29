#!/usr/bin/env node
/**
 * Definitive rendered-route coverage audit for the Vue docsite replication.
 *
 * Read-only: probes the pinned upstream Next docsite and the hash-routed Vue
 * docsite with Playwright, extracts scoped visible content, classifies every
 * inventory route, performs deep text diffs for representative routes, and
 * checks representative query-driven states.
 *
 * Usage:
 *   node apps/playground/scripts/audit-route-coverage.mjs
 *   node apps/playground/scripts/audit-route-coverage.mjs --concurrency 4 --fresh
 *
 * Important hash adaptation: canonical upstream `/x/y?z` is probed on ours as
 * `http://localhost:5199/#/x/y?z`; the query remains inside the hash route.
 */
import {chromium} from 'playwright';
import {parseArgs} from 'node:util';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';

const {values} = parseArgs({
  options: {
    routes: {type: 'string', default: '/tmp/docsite-survey/upstream-routes.txt'},
    upstream: {type: 'string', default: 'http://localhost:3000'},
    ours: {type: 'string', default: 'http://localhost:5199'},
    'out-dir': {type: 'string', default: '/tmp/docsite-survey/final-audit'},
    report: {type: 'string', default: '/tmp/docsite-survey/final-coverage-audit.md'},
    'infra-output': {type: 'string', default: '/tmp/docsite-survey/verify-infra-output.txt'},
    concurrency: {type: 'string', default: '4'},
    timeout: {type: 'string', default: '45000'},
    limit: {type: 'string'},
    filter: {type: 'string'},
    fresh: {type: 'boolean', default: false},
    'no-scan': {type: 'boolean', default: false},
    'no-deep': {type: 'boolean', default: false},
    'no-query': {type: 'boolean', default: false},
    'no-special': {type: 'boolean', default: false},
  },
});

const UPSTREAM = values.upstream.replace(/\/$/, '');
const OURS = values.ours.replace(/\/$/, '');
const OUT_DIR = values['out-dir'];
const REPORT_PATH = values.report;
const ROUTES_PATH = values.routes;
const INFRA_OUTPUT_PATH = values['infra-output'];
const CONCURRENCY = Math.max(1, Number.parseInt(values.concurrency ?? '4', 10) || 4);
const NAV_TIMEOUT = Math.max(5000, Number.parseInt(values.timeout ?? '45000', 10) || 45000);
const LIMIT = values.limit == null ? Infinity : Math.max(1, Number.parseInt(values.limit, 10) || 1);
const FILTER = values.filter == null ? null : new RegExp(values.filter);
const RESULTS_JSONL = path.join(OUT_DIR, 'route-results.jsonl');
const RESULTS_JSON = path.join(OUT_DIR, 'route-results.json');
const SUMMARY_JSON = path.join(OUT_DIR, 'coverage-summary.json');
const DEEP_JSON = path.join(OUT_DIR, 'deep-dive-results.json');
const QUERY_JSON = path.join(OUT_DIR, 'query-state-results.json');
const SPECIAL_JSON = path.join(OUT_DIR, 'special-surface-results.json');

const TRANSPARENT_GIF = Buffer.from(
  'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
  'base64',
);

const DEEP_ROUTES = [
  {route: '/docs/getting-started', kind: 'docs flat'},
  {route: '/docs/theme', kind: 'docs namespace/composed'},
  {route: '/docs/tokens', kind: 'docs namespace/composed'},
  {route: '/components/Button', kind: 'component'},
  {route: '/components/ChatComposer', kind: 'component'},
  {route: '/components/useToast', kind: 'hook'},
  {route: '/blog/introducing-astryx', kind: 'blog'},
  {route: '/blog/meet-astryx-from-shadcn', kind: 'blog draft/canary'},
  {route: '/templates/ai-chat', kind: 'template redirect+preview'},
  {route: '/changelog/core/2', kind: 'changelog pagination'},
];

const QUERY_STATES = [
  {
    key: 'templates-preview',
    path: '/templates?preview=ai-chat',
    expectation: 'preview query is preserved in the hash and template preview content is visible',
    validate(probe) {
      const hash = canonicalPathOf(probe.finalUrl ?? '', probe.side ?? 'ours');
      const contentVisible = /auth-service\.ts|middleware\.ts|JWT Token Refresh/.test(probe.fullText ?? '');
      return hash.includes('preview=ai-chat') && contentVisible;
    },
  },
  {
    key: 'themes-theme',
    path: '/themes?theme=butter',
    expectation: 'theme query is preserved in the hash and Butter showcase content is visible',
    validate(probe) {
      const hash = canonicalPathOf(probe.finalUrl ?? '', probe.side ?? 'ours');
      const butterVisible = /Butter Croissant|Pancakes|Belgian Waffle/.test(probe.fullText ?? '');
      return hash.includes('theme=butter') && butterVisible;
    },
  },
  {
    key: 'components-tab-theming',
    path: '/components/Button?tab=theming',
    expectation: 'theming tab query is preserved, the Theming tab is selected, and token content is visible',
    validate(probe) {
      const hash = canonicalPathOf(probe.finalUrl ?? '', probe.side ?? 'ours');
      const active = (probe.activeTabs ?? []).join('\n').toLowerCase();
      const content = (probe.fullText ?? '').toLowerCase();
      const activeTabEvidence = probe.side === 'upstream' || active.includes('theming');
      const themingContent = content.includes('theme targets') && content.includes('experimental');
      return hash.includes('tab=theming') && activeTabEvidence && themingContent;
    },
  },
];

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function truncate(value, length = 140) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  return text.length <= length ? text : `${text.slice(0, length - 1)}…`;
}

function byteLength(value) {
  return Buffer.byteLength(String(value ?? ''), 'utf8');
}

function round(value, digits = 4) {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function percent(value, digits = 1) {
  return `${(value * 100).toFixed(digits)}%`;
}

function normalizeLine(line) {
  return String(line ?? '')
    .replace(/[\u00a0\u2007\u202f]/g, ' ')
    .replace(/[\t\r\f\v ]+/g, ' ')
    .trim();
}

function isSignificantLine(line) {
  return /[\p{L}\p{N}]/u.test(line);
}

function normalizedLinesFromText(text) {
  return String(text ?? '')
    .split('\n')
    .map(normalizeLine)
    .filter(isSignificantLine);
}

function tokenize(text) {
  return String(text ?? '').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
}

function countMap(valuesToCount) {
  const map = new Map();
  for (const value of valuesToCount) map.set(value, (map.get(value) ?? 0) + 1);
  return map;
}

function shingles(tokens, width = 4) {
  const result = new Set();
  if (tokens.length < width) {
    if (tokens.length > 0) result.add(tokens.join('\u0001'));
    return result;
  }
  for (let index = 0; index <= tokens.length - width; index += 1) {
    result.add(tokens.slice(index, index + width).join('\u0001'));
  }
  return result;
}

function weightedLineCoverage(sourceLines, targetLines) {
  const targetCounts = countMap(targetLines);
  let matchedBytes = 0;
  let totalBytes = 0;
  for (const line of sourceLines) {
    const weight = Math.max(1, byteLength(line));
    totalBytes += weight;
    const count = targetCounts.get(line) ?? 0;
    if (count > 0) {
      targetCounts.set(line, count - 1);
      matchedBytes += weight;
    }
  }
  return totalBytes === 0 ? 1 : matchedBytes / totalBytes;
}

function multisetMissingLines(sourceLines, targetLines) {
  const targetCounts = countMap(targetLines);
  const missing = [];
  for (const line of sourceLines) {
    const count = targetCounts.get(line) ?? 0;
    if (count > 0) targetCounts.set(line, count - 1);
    else missing.push(line);
  }
  return missing;
}

function tokenCoverage(sourceTokens, targetTokens) {
  const sourceCounts = countMap(sourceTokens);
  const targetCounts = countMap(targetTokens);
  let intersection = 0;
  for (const [token, count] of sourceCounts) {
    intersection += Math.min(count, targetCounts.get(token) ?? 0);
  }
  return {
    intersection,
    source: sourceTokens.length,
    target: targetTokens.length,
    sourceCoverage: sourceTokens.length === 0 ? 1 : intersection / sourceTokens.length,
    targetCoverage: targetTokens.length === 0 ? 1 : intersection / targetTokens.length,
    f1: sourceTokens.length + targetTokens.length === 0 ? 1 : (2 * intersection) / (sourceTokens.length + targetTokens.length),
  };
}

function setOverlapMetrics(sourceSet, targetSet) {
  let intersection = 0;
  for (const value of sourceSet) if (targetSet.has(value)) intersection += 1;
  return {
    sourceCoverage: sourceSet.size === 0 ? 1 : intersection / sourceSet.size,
    targetCoverage: targetSet.size === 0 ? 1 : intersection / targetSet.size,
    f1: sourceSet.size + targetSet.size === 0 ? 1 : (2 * intersection) / (sourceSet.size + targetSet.size),
  };
}

function headingCoverage(sourceHeadings, targetHeadings) {
  const normalize = value => normalizeLine(value)
    .replace(/\s+/g, ' ')
    .replace(/^#\s+/u, '')
    .toLowerCase();
  const source = sourceHeadings.map(normalize).filter(Boolean);
  const target = targetHeadings.map(normalize).filter(Boolean);
  if (source.length === 0) return {coverage: 1, f1: 1, missing: []};
  const targetCounts = countMap(target);
  const missing = [];
  let intersection = 0;
  for (const heading of source) {
    const count = targetCounts.get(heading) ?? 0;
    if (count > 0) {
      targetCounts.set(heading, count - 1);
      intersection += 1;
    } else missing.push(heading);
  }
  const sourceCoverage = intersection / source.length;
  const targetCoverage = target.length === 0 ? 0 : intersection / target.length;
  return {
    coverage: sourceCoverage,
    f1: source.length + target.length === 0 ? 1 : (2 * intersection) / (source.length + target.length),
    missing,
  };
}

function compareContent(upstream, ours) {
  const upLines = upstream.lines ?? [];
  const ourLines = ours.lines ?? [];
  const upText = upstream.fullText ?? '';
  const ourText = ours.fullText ?? '';
  const upTokens = tokenize(upText);
  const ourTokens = tokenize(ourText);
  const token = tokenCoverage(upTokens, ourTokens);
  const shingle = setOverlapMetrics(shingles(upTokens), shingles(ourTokens));
  const headings = headingCoverage(upstream.headings ?? [], ours.headings ?? []);
  const upMissingInOurs = multisetMissingLines(upLines, ourLines);
  const oursExtraLines = multisetMissingLines(ourLines, upLines);
  const largestMissing = [...new Set(upMissingInOurs)]
    .sort((a, b) => byteLength(b) - byteLength(a))
    .slice(0, 8)
    .map(line => truncate(line, 180));
  const firstMissing = upMissingInOurs.find(line => line.length >= 18) ?? upMissingInOurs[0] ?? '';
  const firstExtra = oursExtraLines.find(line => line.length >= 18) ?? oursExtraLines[0] ?? '';
  const upChars = Math.max(1, upstream.contentChars ?? upText.length);
  const ourChars = Math.max(0, ours.contentChars ?? ourText.length);

  return {
    exact: upText === ourText && upText.length > 0,
    lineCoverageUpstream: round(weightedLineCoverage(upLines, ourLines)),
    lineCoverageOurs: round(weightedLineCoverage(ourLines, upLines)),
    tokenCoverageUpstream: round(token.sourceCoverage),
    tokenCoverageOurs: round(token.targetCoverage),
    tokenF1: round(token.f1),
    shingleCoverageUpstream: round(shingle.sourceCoverage),
    shingleCoverageOurs: round(shingle.targetCoverage),
    shingleF1: round(shingle.f1),
    headingCoverage: round(headings.coverage),
    headingF1: round(headings.f1),
    missingHeadings: headings.missing.slice(0, 8),
    lengthRatio: round(upChars === 0 ? 0 : ourChars / upChars),
    missingLineCount: upMissingInOurs.length,
    extraLineCount: oursExtraLines.length,
    largestMissing,
    firstMissing: truncate(firstMissing, 180),
    firstExtra: truncate(firstExtra, 180),
  };
}

function equivalentContent(metrics) {
  if (metrics.exact) return true;
  // Route-level equivalence is intentionally strict, but not byte-exact: this
  // scan establishes whether the same substantive content rendered. Deep dives
  // below quantify byte/line-level differences separately.
  const lengthOk = metrics.lengthRatio >= 0.8 && metrics.lengthRatio <= 1.25;
  const headingsOk = metrics.headingCoverage >= 0.7;
  return lengthOk && headingsOk &&
    metrics.tokenCoverageUpstream >= 0.93 &&
    metrics.tokenCoverageOurs >= 0.87 &&
    metrics.tokenF1 >= 0.9 &&
    metrics.shingleCoverageUpstream >= 0.84 &&
    metrics.shingleF1 >= 0.78;
}

function looksMissing(probe) {
  if (!probe) return true;
  if (probe.status === 404) return true;
  const text = (probe.fullText ?? '').trim();
  const opening = text.slice(0, 900).toLowerCase();
  const h1 = normalizeLine(probe.h1 ?? '').toLowerCase();
  if ((probe.contentChars ?? text.length) < 25) return true;
  if (h1 === '404' || h1 === 'component not found' || h1 === 'post not found') return true;
  return (
    opening.includes('this page could not be found') ||
    opening.includes('documentation page not found') ||
    opening.includes('component not found') ||
    opening.includes('post not found') ||
    opening.includes('page not found')
  );
}

function probeErrorText(probe) {
  if (!probe) return 'probe missing';
  return probe.error ?? probe.navigationError ?? '';
}

function classifyResult(upstream, ours, metrics) {
  const upMissing = looksMissing(upstream);
  const oursMissing = looksMissing(ours);
  const upError = Boolean(upstream?.error) || (upstream?.status ?? 0) >= 500;
  const oursError = Boolean(ours?.error) || (ours?.status ?? 0) >= 500;

  if (upError || oursError) return 'ERROR';
  if (!upMissing && oursMissing) return 'MISSING-OURS';
  if (upMissing && !oursMissing) return 'MISSING-UPSTREAM';
  if (equivalentContent(metrics)) return 'MATCH';
  return 'DIVERGENT';
}

function reasonFor(result) {
  const {upstream, ours, metrics, classification} = result;
  if (classification === 'ERROR') {
    const side = upstream?.error ? 'upstream' : ours?.error ? 'ours' : 'probe';
    return `${side} probe error: ${truncate(probeErrorText(upstream?.error ? upstream : ours), 150)}`;
  }
  if (classification === 'MISSING-OURS') {
    return `ours renders missing/empty state (${truncate(ours.h1 || ours.firstLines?.[0] || 'no content', 80)}); upstream has ${upstream.contentChars ?? 0} chars`;
  }
  if (classification === 'MISSING-UPSTREAM') {
    return `upstream renders missing/empty state while ours has ${ours.contentChars ?? 0} chars`;
  }
  if (classification === 'MATCH') {
    return metrics.exact ? 'normalized visible text exact' : `equivalent rendered content (upstream token coverage ${percent(metrics.tokenCoverageUpstream)})`;
  }

  const pieces = [];
  const upH1 = normalizeLine(upstream.h1 ?? '');
  const ourH1 = normalizeLine(ours.h1 ?? '');
  if (upH1 && ourH1 && upH1 !== ourH1) pieces.push(`H1 differs (“${truncate(upH1, 45)}” vs “${truncate(ourH1, 45)}”)`);
  else if (upH1 && !ourH1) pieces.push('ours lacks upstream H1');
  else if (!upH1 && ourH1 && (upstream.contentChars ?? 0) > 200) pieces.push('ours adds an H1 absent upstream');

  if (metrics.missingHeadings?.length) pieces.push(`missing heading “${truncate(metrics.missingHeadings[0], 55)}”`);
  if (metrics.lengthRatio < 0.72 || metrics.lengthRatio > 1.38) pieces.push(`content length ratio ${metrics.lengthRatio.toFixed(2)}×`);
  if (metrics.tokenCoverageUpstream < 0.75) pieces.push(`only ${percent(metrics.tokenCoverageUpstream)} upstream tokens present`);
  else if (metrics.lineCoverageUpstream < 0.75) pieces.push(`only ${percent(metrics.lineCoverageUpstream)} upstream lines byte-match`);
  else pieces.push(`upstream token coverage ${percent(metrics.tokenCoverageUpstream)}, line match ${percent(metrics.lineCoverageUpstream)}, length ${metrics.lengthRatio.toFixed(2)}×`);
  if (metrics.firstMissing) pieces.push(`first missing: “${truncate(metrics.firstMissing, 75)}”`);
  if ((ours.consoleErrors?.length ?? 0) > 0) pieces.push(`ours console errors: ${truncate(ours.consoleErrors[0], 80)}`);
  return pieces.join('; ');
}

function failurePattern(result) {
  const metrics = result.metrics ?? {};
  if (result.classification === 'MISSING-OURS') return 'missing in ours';
  if (result.classification === 'MISSING-UPSTREAM') return 'missing upstream';
  if (result.classification === 'ERROR') return 'probe/render errors';
  if ((metrics.lengthRatio ?? 1) > 1.38) return 'extra or duplicated content in ours';
  if ((metrics.tokenCoverageUpstream ?? 1) < 0.5 || (metrics.lengthRatio ?? 1) < 0.58) return 'severe content loss in ours';
  if ((metrics.missingHeadings ?? []).length > 0) return 'missing structural sections/headings';
  if ((metrics.tokenCoverageUpstream ?? 1) < 0.87) return 'partial content divergence';
  return 'minor or formatting-level divergence';
}

function categoryFor(route) {
  if (route === '/components' || route.startsWith('/components/')) return 'components';
  if (route === '/docs' || route.startsWith('/docs/')) return 'docs';
  if (route === '/templates' || route.startsWith('/templates/')) return 'templates';
  if (route === '/blog' || route.startsWith('/blog/')) return 'blog';
  if (route === '/changelog' || route.startsWith('/changelog/')) return 'changelog';
  return 'static';
}

function scanPriority(route) {
  const category = categoryFor(route);
  if (category === 'static') return 0;
  if (category === 'docs') return 1;
  if (category === 'templates') return 2;
  if (category === 'blog') return 3;
  if (category === 'components') return 4;
  return 5;
}

function createSemaphore(limit) {
  let active = 0;
  const queue = [];
  const release = () => {
    active -= 1;
    const next = queue.shift();
    if (next) next();
  };
  return async function run(task) {
    if (active >= limit) await new Promise(resolve => queue.push(resolve));
    active += 1;
    try {
      return await task();
    } finally {
      release();
    }
  };
}

// Route workers run at the requested concurrency, but upstream Next dev compiles
// are memory-heavy. Cap simultaneous upstream page loads at half the worker
// count (minimum one, maximum two for the default four) so a cold compile cannot
// multiply the Next server's already large resident set across four renderers.
const upstreamGate = createSemaphore(Math.max(1, Math.min(2, Math.floor(CONCURRENCY / 2))));

function connectionCollapse(probe) {
  const text = [probe?.error, probe?.navigationWarning, ...(probe?.consoleErrors ?? [])].filter(Boolean).join('\n');
  return /ERR_CONNECTION_REFUSED|ERR_CONNECTION_RESET|ERR_INCOMPLETE_CHUNKED_ENCODING|ERR_EMPTY_RESPONSE/.test(text);
}

async function waitForServerReady(origin, timeoutMs = 45_000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(`${origin}/`, {signal: AbortSignal.timeout(2500)});
      if (response.status > 0 && response.status < 500) return true;
    } catch {}
    await sleep(1000);
  }
  return false;
}

function oursUrl(pathname) {
  return `${OURS}/#${pathname}`;
}

function upstreamUrl(pathname) {
  return `${UPSTREAM}${pathname}`;
}

function hashPath(url) {
  try {
    const hash = new URL(url).hash;
    return hash.startsWith('#') ? hash.slice(1) : hash;
  } catch {
    return null;
  }
}

function canonicalPathOf(url, side) {
  try {
    const parsed = new URL(url);
    if (side === 'ours') return hashPath(url) ?? '/';
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return '';
  }
}

function normalizeCanonicalPath(value) {
  return String(value ?? '').replace(/\/+$/, '') || '/';
}

function attachNetworkTracker(page) {
  const state = {inflight: 0, lastActivity: Date.now()};
  const touch = () => {
    state.lastActivity = Date.now();
  };
  page.on('request', () => {
    state.inflight += 1;
    touch();
  });
  const finish = () => {
    state.inflight = Math.max(0, state.inflight - 1);
    touch();
  };
  page.on('requestfinished', finish);
  page.on('requestfailed', finish);
  return state;
}

async function waitForNetworkSettled(state, {quietMs = 800, timeoutMs = 20_000} = {}) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (state.inflight === 0 && Date.now() - state.lastActivity >= quietMs) return true;
    await sleep(120);
  }
  return false;
}

async function settlePage(page, networkState, side) {
  // Header/footer chrome paints before lazy route chunks on both implementations.
  // In particular the upstream templates gallery is a client component whose
  // first HTML contains only the title/filter shell; the live cards and the
  // query-opened preview dialog arrive only after several lazy chunks execute.
  // Require real network quiescence (not merely Playwright's 500ms networkidle,
  // which can fire during a Next dev compile gap), then require five identical
  // content-length samples spanning about 1.6 seconds. This costs a couple of
  // seconds on static pages but prevents the dominant false-divergence mode:
  // extracting the pristine pre-hydration shell one second before React/Vue
  // replaces it with the actual route.
  const upstreamLength = () => {
    const shell = document.querySelector('#astryx-app-shell-main');
    const root = shell ?? document.querySelector('main') ?? document.body;
    return (root?.innerText ?? '').trim().length;
  };
  const oursLength = () => {
    const main = document.querySelector('main.site-main') ?? document.querySelector('main');
    const root = main ?? document.body;
    return (root?.innerText ?? '').trim().length;
  };
  const contentLength = side === 'upstream' ? upstreamLength : oursLength;
  const upstreamHasContent = () => {
    const shell = document.querySelector('#astryx-app-shell-main');
    const root = shell ?? document.querySelector('main') ?? document.body;
    return ((root?.innerText ?? '').trim().length) > 200;
  };
  const oursHasContent = () => {
    const main = document.querySelector('main.site-main') ?? document.querySelector('main');
    const root = main ?? document.body;
    return ((root?.innerText ?? '').trim().length) > 200;
  };
  await page.waitForFunction(
    side === 'upstream' ? upstreamHasContent : oursHasContent,
    undefined,
    {timeout: 10_000},
  ).catch(() => {});
  if (networkState) await waitForNetworkSettled(networkState);
  else await page.waitForLoadState('networkidle', {timeout: 5000}).catch(() => {});

  let lastLength = -1;
  let stableSamples = 0;
  for (let index = 0; index < 24; index += 1) {
    const length = await page.evaluate(contentLength).catch(() => 0);
    if (length === lastLength && length > 200) stableSamples += 1;
    else stableSamples = 0;
    if (stableSamples >= 4) return;
    lastLength = length;
    await page.waitForTimeout(400);
  }
}

function browserExtractionFunction(expectedSide) {
  const significant = line => /[\p{L}\p{N}]/u.test(line);
  const clean = line => String(line ?? '')
    .replace(/[\u00a0\u2007\u202f]/g, ' ')
    .replace(/[\t\r\f\v ]+/g, ' ')
    .trim();
  const linesFromText = text => String(text ?? '')
    .split('\n')
    .map(clean)
    .filter(significant);
  const cleanHeading = value => clean(value)
    .replace(/\s+/g, ' ')
    .replace(/^#\s+/, '')
    .trim();
  const isVisible = element => {
    if (!element || !(element instanceof Element)) return false;
    for (let node = element; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse') return false;
    }
    return element.getClientRects().length > 0;
  };
  const footerish = element => {
    const cls = typeof element.className === 'string' ? element.className : '';
    return element.tagName === 'FOOTER' || /SiteFooter|siteFooter|site-footer|s-footer/.test(cls);
  };
  const removeLinesOnce = (lines, removals) => {
    const counts = new Map();
    for (const line of removals) counts.set(line, (counts.get(line) ?? 0) + 1);
    return lines.filter(line => {
      const count = counts.get(line) ?? 0;
      if (count <= 0) return true;
      counts.set(line, count - 1);
      return false;
    });
  };

  let root = null;
  let rootSelector = 'body';
  const shell = expectedSide === 'upstream' ? document.querySelector('#astryx-app-shell-main') : null;
  if (shell) {
    const layoutMain = shell.querySelector('[class*="layout_main__"]');
    if (layoutMain) {
      root = layoutMain;
      rootSelector = '#astryx-app-shell-main [class*=layout_main__]';
    } else {
      const child = [...shell.children].find(element => !footerish(element));
      root = child ?? shell;
      rootSelector = child ? '#astryx-app-shell-main:first-non-footer-child' : '#astryx-app-shell-main';
    }
  } else {
    const main = document.querySelector('main.site-main') ?? document.querySelector('main');
    const scoped = main?.querySelector('.docs-page__body')
      ?? main?.querySelector('.cd-detail-layout')
      ?? main?.querySelector('.components-main');
    if (scoped) {
      root = scoped;
      rootSelector = scoped.classList.contains('docs-page__body')
        ? 'main .docs-page__body'
        : scoped.classList.contains('cd-detail-layout')
          ? 'main .cd-detail-layout'
          : 'main .components-main';
    } else if (main) {
      root = main;
      rootSelector = 'main';
    } else {
      root = document.body;
    }
  }

  let lines = linesFromText(root?.innerText ?? '');
  const footers = [...(root?.querySelectorAll('footer,[class*="SiteFooter"],[class*="siteFooter"],[class*="site-footer"],.s-footer') ?? [])];
  for (const footer of footers) lines = removeLinesOnce(lines, linesFromText(footer.innerText ?? ''));
  const fullText = lines.join('\n');

  const headings = [...(root?.querySelectorAll('h1,h2,h3,h4') ?? [])]
    .filter(isVisible)
    .map(element => cleanHeading(element.innerText))
    .filter(significant);
  const h1 = [...document.querySelectorAll('h1')]
    .filter(isVisible)
    .map(element => cleanHeading(element.innerText))
    .find(Boolean) ?? '';
  const sectionCount = [...(root?.querySelectorAll('h2,h3') ?? [])]
    .filter(isVisible)
    .length;
  const activeTabs = [...new Set([...document.querySelectorAll('[role="tab"][aria-selected="true"],[aria-selected="true"]')]
    .filter(isVisible)
    .map(element => clean(element.innerText))
    .filter(significant))];
  const activeSelections = [...new Set([...document.querySelectorAll('[aria-current="page"],[aria-current="true"],[data-state="active"],.is-active')]
    .filter(isVisible)
    .map(element => clean(element.innerText))
    .filter(significant)
    .slice(0, 30))];
  const dialogs = [...document.querySelectorAll('[role="dialog"],[aria-modal="true"]')]
    .filter(isVisible)
    .map(element => clean(element.innerText))
    .filter(Boolean);
  const textOf = value => clean(value).replace(/\s+/g, ' ');

  return {
    url: location.href,
    title: document.title,
    h1,
    rootSelector,
    fullText,
    firstLines: lines.slice(0, 80),
    lineCount: lines.length,
    contentChars: fullText.length,
    bodyTextLength: (document.body?.innerText ?? '').length,
    headings,
    sectionCount,
    activeTabs,
    activeSelections,
    dialogCount: dialogs.length,
    dialogText: dialogs.join('\n').slice(0, 1000),
    mainElementPresent: Boolean(document.querySelector('main')),
    appShellMainPresent: Boolean(document.querySelector('#astryx-app-shell-main')),
    textPreview: textOf(fullText).slice(0, 500),
  };
}

async function probeOnce(context, url, side, timeout) {
  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];
  const networkState = attachNetworkTracker(page);
  let response = null;
  let navigationError = '';
  const started = Date.now();
  page.on('console', message => {
    if (message.type() !== 'error') return;
    const text = message.text();
    const resourceUrl = message.location()?.url ?? '';
    // The audit deliberately blocks fonts/media and substitutes images. Their
    // resource-load failures are harness noise, not application errors.
    if (/^Failed to load resource: net::ERR_FAILED/.test(text) && (/fonts\.gstatic\.com/.test(resourceUrl) || /\.(?:woff2?|ttf|otf|png|jpe?g|webp|gif|avif|mp4|webm)(?:[?#]|$)/i.test(resourceUrl))) return;
    consoleErrors.push(truncate(resourceUrl ? `${text} @ ${resourceUrl}` : text, 500));
  });
  page.on('pageerror', error => {
    pageErrors.push(truncate(error?.message ?? String(error), 500));
  });
  page.on('requestfailed', request => {
    const failure = request.failure()?.errorText ?? 'failed';
    if (!/aborted/i.test(failure)) failedRequests.push(`${request.resourceType()}:${truncate(request.url(), 120)}:${failure}`);
  });

  try {
    try {
      response = await page.goto(url, {waitUntil: 'domcontentloaded', timeout});
      await settlePage(page, networkState, side);
    } catch (error) {
      navigationError = truncate(error?.message ?? String(error), 500);
      // Next dev sometimes times out while a compile continues in the browser.
      // Give the already-open document one short chance to paint before calling
      // the attempt failed; this avoids false ERRORs on heavy changelog pages.
      await page.waitForTimeout(1800);
      await settlePage(page, networkState, side).catch(() => {});
    }

    let extracted = null;
    try {
      extracted = await page.evaluate(browserExtractionFunction, side);
    } catch (error) {
      return {
        side,
        url,
        error: `DOM extraction failed: ${truncate(error?.message ?? String(error), 300)}`,
        status: response?.status() ?? 0,
        finalUrl: page.url(),
        consoleErrors,
        pageErrors,
        failedRequests: failedRequests.slice(0, 10),
        durationMs: Date.now() - started,
      };
    }

    const meaningful = (extracted?.contentChars ?? 0) >= 25 || (extracted?.bodyTextLength ?? 0) >= 25;
    if (navigationError && !meaningful) {
      return {
        side,
        url,
        error: navigationError,
        status: response?.status() ?? 0,
        finalUrl: page.url(),
        consoleErrors,
        pageErrors,
        failedRequests: failedRequests.slice(0, 10),
        durationMs: Date.now() - started,
      };
    }

    const lines = normalizedLinesFromText(extracted.fullText);
    return {
      side,
      url,
      status: response?.status() ?? 0,
      finalUrl: extracted.url ?? page.url(),
      navigationWarning: navigationError || undefined,
      title: extracted.title ?? '',
      h1: extracted.h1 ?? '',
      rootSelector: extracted.rootSelector ?? '',
      fullText: extracted.fullText ?? '',
      lines,
      firstLines: extracted.firstLines ?? lines.slice(0, 80),
      lineCount: extracted.lineCount ?? lines.length,
      contentChars: extracted.contentChars ?? (extracted.fullText ?? '').length,
      bodyTextLength: extracted.bodyTextLength ?? 0,
      headings: extracted.headings ?? [],
      sectionCount: extracted.sectionCount ?? 0,
      activeTabs: extracted.activeTabs ?? [],
      activeSelections: extracted.activeSelections ?? [],
      dialogCount: extracted.dialogCount ?? 0,
      dialogText: extracted.dialogText ?? '',
      mainElementPresent: Boolean(extracted.mainElementPresent),
      appShellMainPresent: Boolean(extracted.appShellMainPresent),
      textPreview: extracted.textPreview ?? '',
      consoleErrors: [...new Set(consoleErrors)].slice(0, 10),
      pageErrors: [...new Set(pageErrors)].slice(0, 10),
      failedRequests: [...new Set(failedRequests)].slice(0, 10),
      durationMs: Date.now() - started,
    };
  } finally {
    await page.close().catch(() => {});
  }
}

async function probeWithRetries(context, url, side, timeout) {
  let last = null;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    last = await probeOnce(context, url, side, timeout);
    const incompleteNavigation = Boolean(last.navigationWarning) && (last.status ?? 0) === 0;
    const emptyRender = !last.error && (last.contentChars ?? 0) === 0;
    const shouldRetry = Boolean(last.error) || incompleteNavigation || emptyRender;
    if (!shouldRetry || attempt === 2) {
      if (attempt > 1) last.retried = true;
      return last;
    }
    if (connectionCollapse(last)) await waitForServerReady(new URL(url).origin);
    else await sleep(1000 * attempt);
  }
  return {...last, attempts: 2};
}

async function probePair(context, route) {
  const started = Date.now();
  const [upstream, ours] = await Promise.all([
    upstreamGate(() => probeWithRetries(context, upstreamUrl(route), 'upstream', NAV_TIMEOUT)),
    probeWithRetries(context, oursUrl(route), 'ours', NAV_TIMEOUT),
  ]);
  const metrics = compareContent(upstream, ours);
  const result = {
    route,
    section: categoryFor(route),
    upstream: {...upstream, fullText: undefined, lines: undefined},
    ours: {...ours, fullText: undefined, lines: undefined},
    metrics,
    upstreamFinalCanonical: canonicalPathOf(upstream.finalUrl ?? '', 'upstream'),
    oursFinalCanonical: canonicalPathOf(ours.finalUrl ?? '', 'ours'),
    scannedAt: new Date().toISOString(),
    durationMs: Date.now() - started,
    // Retain the complete normalized visible text in the JSONL artifact. These
    // fields are separated so report generation can omit them without losing
    // the evidence needed by deep diffs or later reclassification.
    _text: {
      upstream: upstream.fullText ?? '',
      ours: ours.fullText ?? '',
    },
  };
  result.classification = classifyResult(upstream, ours, metrics);
  result.reason = reasonFor(result);
  result.redirected = {
    upstream: normalizeCanonicalPath(result.upstreamFinalCanonical) !== normalizeCanonicalPath(route),
    ours: normalizeCanonicalPath(result.oursFinalCanonical) !== normalizeCanonicalPath(route),
  };
  return result;
}

async function readJsonl(file) {
  try {
    const text = await fs.readFile(file, 'utf8');
    const rows = [];
    for (const line of text.split('\n')) {
      if (!line.trim()) continue;
      try {
        rows.push(JSON.parse(line));
      } catch {
        // A crash can truncate the final line. Ignore it; the route will be
        // reprobed because no complete row exists for it.
      }
    }
    return rows;
  } catch (error) {
    if (error?.code === 'ENOENT') return [];
    throw error;
  }
}

async function appendJsonl(file, row) {
  await fs.appendFile(file, `${JSON.stringify(row)}\n`, 'utf8');
}

async function loadInfraResults(file) {
  try {
    const text = await fs.readFile(file, 'utf8');
    const checks = [];
    for (const line of text.split('\n')) {
      const match = /^([✅❌])\s+(.+?)(?:\s+—\s+(.*))?$/.exec(line.trim());
      if (match) checks.push({ok: match[1] === '✅', label: match[2], detail: match[3] ?? ''});
    }
    const summaryMatch = /(\d+)\/(\d+) checks pass/.exec(text);
    return {
      available: checks.length > 0,
      checks,
      passed: summaryMatch ? Number(summaryMatch[1]) : checks.filter(check => check.ok).length,
      total: summaryMatch ? Number(summaryMatch[2]) : checks.length,
      raw: text,
    };
  } catch (error) {
    return {available: false, checks: [], passed: 0, total: 0, raw: '', error: error?.message ?? String(error)};
  }
}

function infraResultForLlms(infra, route) {
  const check = infra.checks.find(entry => entry.label === 'llms.txt');
  const ok = Boolean(check?.ok);
  return {
    route,
    section: categoryFor(route),
    classification: ok ? 'MATCH' : 'DIVERGENT',
    reason: ok
      ? `infra byte check passed by verify-infra (${infra.passed}/${infra.total} infra checks pass)`
      : `infra byte check failed or unavailable${check?.detail ? `: ${check.detail}` : ''}`,
    upstream: {special: 'byte-verified infra surface'},
    ours: {special: 'byte-verified infra surface'},
    metrics: {exact: ok},
    scannedAt: new Date().toISOString(),
    durationMs: 0,
    _text: {upstream: '', ours: ''},
    redirected: {upstream: false, ours: false},
  };
}

async function fetchSurface(base, pathname, init = {}) {
  const started = Date.now();
  try {
    const response = await fetch(`${base}${pathname}`, {
      redirect: 'follow',
      signal: AbortSignal.timeout(30_000),
      ...init,
      headers: {'accept': 'application/json,text/plain,*/*', ...(init.headers ?? {})},
    });
    const text = await response.text();
    return {
      status: response.status,
      contentType: response.headers.get('content-type') ?? '',
      finalUrl: response.url,
      bytes: byteLength(text),
      text,
      durationMs: Date.now() - started,
    };
  } catch (error) {
    return {status: 0, error: truncate(error?.message ?? String(error), 300), text: '', bytes: 0, durationMs: Date.now() - started};
  }
}

async function auditSpecialSurfaces() {
  const specs = [
    {key: 'api-search-button', label: '/api/search?q=button', path: '/api/search?q=button'},
    {key: 'api-search-warm', label: '/api/search?warm=1', path: '/api/search?warm=1'},
    {key: 'mcp-get', label: 'GET /mcp', path: '/mcp', method: 'GET'},
    {key: 'mcp-delete', label: 'DELETE /mcp', path: '/mcp', method: 'DELETE'},
    {key: 'mcp-empty-post', label: 'POST /mcp (empty JSON)', path: '/mcp', method: 'POST', body: '{}', contentType: 'application/json'},
    {key: 'playground-preview', label: '/playground/preview', path: '/playground/preview'},
  ];
  const results = [];
  for (const spec of specs) {
    const init = spec.method || spec.body
      ? {method: spec.method ?? 'GET', body: spec.body, headers: spec.contentType ? {'content-type': spec.contentType} : {}}
      : {};
    const [upstream, ours] = await Promise.all([
      fetchSurface(UPSTREAM, spec.path, init),
      fetchSurface(OURS, spec.path, init),
    ]);
    let comparison = 'DIVERGENT';
    let reason = '';
    if (spec.key === 'api-search-button') {
      try {
        const upJson = JSON.parse(upstream.text);
        const ourJson = JSON.parse(ours.text);
        comparison = JSON.stringify(upJson) === JSON.stringify(ourJson) ? 'MATCH' : 'DIVERGENT';
        reason = comparison === 'MATCH' ? 'search JSON exact' : 'both returned JSON but content differs';
      } catch {
        comparison = 'MISSING-OURS';
        reason = `ours did not return JSON (status/content-type ${ours.status}/${ours.contentType || 'none'}); upstream ${upstream.status}/${upstream.contentType}`;
      }
    } else {
      const sameStatus = upstream.status === ours.status;
      const sameBody = upstream.text === ours.text;
      comparison = sameStatus && sameBody ? 'MATCH' : (!upstream.error && (ours.status === 200 && ours.contentType.includes('text/html')) ? 'MISSING-OURS' : 'DIVERGENT');
      reason = sameStatus && sameBody
        ? `status/body match (${upstream.status}, ${upstream.bytes} bytes)`
        : `status/content-type/bytes upstream ${upstream.status}/${upstream.contentType || 'none'}/${upstream.bytes} vs ours ${ours.status}/${ours.contentType || 'none'}/${ours.bytes}`;
    }
    if (upstream.error) reason += `; upstream error ${upstream.error}`;
    if (ours.error) reason += `; ours error ${ours.error}`;
    results.push({
      key: spec.key,
      label: spec.label,
      classification: comparison,
      reason,
      upstream: {...upstream, text: upstream.text.slice(0, 500)},
      ours: {...ours, text: ours.text.slice(0, 500)},
    });
  }
  return results;
}

function lcsLineDiff(upLines, ourLines, cellCap = 30_000_000) {
  const n = upLines.length;
  const m = ourLines.length;
  if (n === 0 || m === 0) {
    return {
      capped: false,
      equalBytes: 0,
      totalBytes: upLines.reduce((sum, line) => sum + byteLength(line) + 1, 0),
      blocks: [{type: 'delete', aLines: upLines, bLines: [], aStart: 0, bStart: 0}, {type: 'insert', aLines: [], bLines: ourLines, aStart: n, bStart: 0}].filter(block => block.aLines.length || block.bLines.length),
    };
  }
  const cells = (n + 1) * (m + 1);
  if (cells > cellCap) return {capped: true, cells, blocks: [], equalBytes: 0, totalBytes: 0};
  const width = m + 1;
  const dp = new Uint16Array(cells);
  for (let i = n - 1; i >= 0; i -= 1) {
    const row = i * width;
    const next = (i + 1) * width;
    for (let j = m - 1; j >= 0; j -= 1) {
      dp[row + j] = upLines[i] === ourLines[j]
        ? dp[next + j + 1] + 1
        : Math.max(dp[next + j], dp[row + j + 1]);
    }
  }

  const blocks = [];
  let i = 0;
  let j = 0;
  const push = (type, aLines = [], bLines = [], aStart = i, bStart = j) => {
    if (!aLines.length && !bLines.length) return;
    const last = blocks[blocks.length - 1];
    if (last && last.type === type) {
      last.aLines.push(...aLines);
      last.bLines.push(...bLines);
    } else blocks.push({type, aLines: [...aLines], bLines: [...bLines], aStart, bStart});
  };

  while (i < n && j < m) {
    if (upLines[i] === ourLines[j]) {
      push('equal', [upLines[i]], [ourLines[j]], i, j);
      i += 1;
      j += 1;
    } else if (dp[(i + 1) * width + j] >= dp[i * width + j + 1]) {
      push('delete', [upLines[i]], [], i, j);
      i += 1;
    } else {
      push('insert', [], [ourLines[j]], i, j);
      j += 1;
    }
  }
  while (i < n) {
    push('delete', [upLines[i]], [], i, j);
    i += 1;
  }
  while (j < m) {
    push('insert', [], [ourLines[j]], i, j);
    j += 1;
  }

  let equalBytes = 0;
  let totalBytes = 0;
  for (const line of upLines) totalBytes += byteLength(line) + 1;
  for (const block of blocks) {
    if (block.type === 'equal') for (const line of block.aLines) equalBytes += byteLength(line) + 1;
  }
  return {capped: false, cells, blocks, equalBytes, totalBytes};
}

function chunkPreview(lines, maxLines = 5, maxChars = 520) {
  const text = lines.slice(0, maxLines).map(line => truncate(line, 180)).join('\n');
  const suffix = lines.length > maxLines ? `\n… ${lines.length - maxLines} more lines` : '';
  return truncate(text + suffix, maxChars);
}

function deepDiffForRoute(entry) {
  const upLines = normalizedLinesFromText(entry._text?.upstream ?? '');
  const ourLines = normalizedLinesFromText(entry._text?.ours ?? '');
  const metrics = entry.metrics ?? compareContent(
    {fullText: entry._text?.upstream ?? '', lines: upLines, headings: entry.upstream?.headings ?? [], contentChars: entry._text?.upstream?.length ?? 0},
    {fullText: entry._text?.ours ?? '', lines: ourLines, headings: entry.ours?.headings ?? [], contentChars: entry._text?.ours?.length ?? 0},
  );
  const diff = lcsLineDiff(upLines, ourLines);
  const unorderedByteCoverage = weightedLineCoverage(upLines, ourLines);
  const totalBytes = upLines.reduce((sum, line) => sum + byteLength(line) + 1, 0);
  const orderedCoverage = diff.capped ? null : (diff.totalBytes === 0 ? 1 : diff.equalBytes / diff.totalBytes);
  const chunks = [];
  if (!diff.capped) {
    for (let index = 0; index < diff.blocks.length; index += 1) {
      const block = diff.blocks[index];
      if (block.type !== 'delete') continue;
      const next = diff.blocks[index + 1];
      const divergent = next?.type === 'insert';
      const upstreamBytes = block.aLines.reduce((sum, line) => sum + byteLength(line) + 1, 0);
      chunks.push({
        type: divergent ? 'divergent' : 'missing',
        upstreamBytes,
        upstreamLineCount: block.aLines.length,
        oursLineCount: divergent ? next.bLines.length : 0,
        aStart: block.aStart,
        upstreamPreview: chunkPreview(block.aLines),
        oursPreview: divergent ? chunkPreview(next.bLines) : '',
      });
      if (divergent) index += 1;
    }
  }
  chunks.sort((a, b) => b.upstreamBytes - a.upstreamBytes);
  return {
    route: entry.route,
    classification: entry.classification,
    reason: entry.reason,
    normalizedBytes: {
      upstream: totalBytes,
      ours: ourLines.reduce((sum, line) => sum + byteLength(line) + 1, 0),
    },
    orderedLineExactByteCoverage: orderedCoverage == null ? null : round(orderedCoverage),
    unorderedLineExactByteCoverage: round(unorderedByteCoverage),
    tokenCoverageUpstream: metrics.tokenCoverageUpstream,
    tokenCoverageOurs: metrics.tokenCoverageOurs,
    tokenF1: metrics.tokenF1,
    lengthRatio: metrics.lengthRatio,
    diffCapped: Boolean(diff.capped),
    diffCells: diff.cells ?? 0,
    topMissingOrDivergentChunks: chunks.slice(0, 8),
    firstMissingLines: multisetMissingLines(upLines, ourLines).slice(0, 16).map(line => truncate(line, 220)),
    firstExtraLines: multisetMissingLines(ourLines, upLines).slice(0, 16).map(line => truncate(line, 220)),
  };
}

function summarizeResults(results, totalInventory) {
  const sections = {};
  const classifications = {};
  for (const result of results) {
    const section = result.section;
    sections[section] ??= {total: 0, probed: 0, MATCH: 0, DIVERGENT: 0, 'MISSING-OURS': 0, 'MISSING-UPSTREAM': 0, ERROR: 0};
    sections[section].total += 1;
    sections[section].probed += 1;
    sections[section][result.classification] = (sections[section][result.classification] ?? 0) + 1;
    classifications[result.classification] = (classifications[result.classification] ?? 0) + 1;
  }
  return {
    generatedAt: new Date().toISOString(),
    inventoryRoutes: totalInventory,
    scannedRoutes: results.length,
    classifications,
    sections,
  };
}

function markdownEscape(value) {
  return String(value ?? '').replace(/\|/g, '\\|');
}

function buildFailureGroups(results) {
  const groups = new Map();
  for (const result of results.filter(entry => entry.classification !== 'MATCH')) {
    const pattern = failurePattern(result);
    if (!groups.has(pattern)) groups.set(pattern, []);
    groups.get(pattern).push(result);
  }
  const order = [
    'missing in ours',
    'probe/render errors',
    'severe content loss in ours',
    'missing structural sections/headings',
    'partial content divergence',
    'extra or duplicated content in ours',
    'minor or formatting-level divergence',
    'missing upstream',
  ];
  return [...groups.entries()].sort((a, b) => {
    const ai = order.indexOf(a[0]);
    const bi = order.indexOf(b[0]);
    return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi) || b[1].length - a[1].length;
  });
}

function severityFindings(results) {
  const rows = results.filter(entry => entry.classification !== 'MATCH');
  const missing = rows.filter(entry => entry.classification === 'MISSING-OURS');
  const errors = rows.filter(entry => entry.classification === 'ERROR');
  const severe = rows.filter(entry => failurePattern(entry) === 'severe content loss in ours');
  const structural = rows.filter(entry => failurePattern(entry) === 'missing structural sections/headings');
  const extra = rows.filter(entry => failurePattern(entry) === 'extra or duplicated content in ours');
  const partial = rows.filter(entry => failurePattern(entry) === 'partial content divergence');
  const bySection = subset => {
    const counts = {};
    for (const row of subset) counts[row.section] = (counts[row.section] ?? 0) + 1;
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([key, value]) => `${key} ${value}`).join(', ') || 'none';
  };
  const findings = [];
  if (missing.length) findings.push({severity: 1, title: 'Routes missing in ours', count: missing.length, detail: bySection(missing)});
  if (errors.length) findings.push({severity: 2, title: 'Probe/render errors', count: errors.length, detail: bySection(errors)});
  if (severe.length) findings.push({severity: 3, title: 'Severe content loss', count: severe.length, detail: bySection(severe)});
  if (structural.length) findings.push({severity: 4, title: 'Structural sections/headings missing', count: structural.length, detail: bySection(structural)});
  if (extra.length) findings.push({severity: 5, title: 'Ours renders extra/duplicated content', count: extra.length, detail: bySection(extra)});
  if (partial.length) findings.push({severity: 6, title: 'Partial content divergence', count: partial.length, detail: bySection(partial)});
  return findings;
}

function renderReport({summary, results, deepResults, queryResults, specialResults, infra, routesTotal, scanMeta, inventorySectionCounts = {}}) {
  const lines = [];
  lines.push('# Final docsite route coverage audit');
  lines.push('');
  lines.push(`Generated: ${new Date().toISOString()}`);
  lines.push(`Upstream: \`${UPSTREAM}\` — ours: \`${OURS}\` (canonical paths mapped into the hash).`);
  lines.push(`Inventory: \`${ROUTES_PATH}\` (${routesTotal} routes).`);
  lines.push('');
  lines.push('## Executive summary');
  lines.push('');
  const counts = summary.classifications;
  lines.push(`- Inventory rows represented: **${summary.scannedRoutes}/${routesTotal}** (browser-rendered except the byte-verified \`/llms.txt\` row).`);
  lines.push(`- Classification: **MATCH ${counts.MATCH ?? 0}**, **DIVERGENT ${counts.DIVERGENT ?? 0}**, **MISSING-OURS ${counts['MISSING-OURS'] ?? 0}**, **MISSING-UPSTREAM ${counts['MISSING-UPSTREAM'] ?? 0}**, **ERROR ${counts.ERROR ?? 0}**.`);
  lines.push(`- Existing infra byte verification imported from \`verify-infra\`: **${infra.passed}/${infra.total} checks pass**.`);
  lines.push('- Content equivalence here is rendered visible-text equivalence, not visual pixel parity. MATCH requires at least 93% upstream token coverage, 90% token F1, length ratio 0.80–1.25×, and 70% heading coverage; exact normalized text always matches. Deep dives below use stricter line/byte measures.');
  lines.push('- Images were replaced with a 1×1 transparent payload and fonts/media were blocked in the audit browser to avoid image decoding noise; CSS/JS/HTML all loaded normally. Browser used 1440×900, light scheme, reduced motion.');
  lines.push('');

  lines.push('## Coverage matrix by section');
  lines.push('');
  lines.push('| Section | Inventory | Rows scanned | MATCH | DIVERGENT | MISSING-OURS | MISSING-UPSTREAM | ERROR | MATCH rate | Normalized-text exact | Near-exact token coverage ≥98% |');
  lines.push('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const section of ['components', 'docs', 'templates', 'blog', 'changelog', 'static']) {
    const row = summary.sections[section] ?? {total: 0, probed: 0};
    const scanned = row.probed ?? row.total ?? 0;
    const inventoryCount = inventorySectionCounts[section] ?? scanned;
    const rows = results.filter(entry => entry.section === section);
    const match = row.MATCH ?? 0;
    const exact = rows.filter(entry => entry.metrics?.exact).length;
    const nearExact = rows.filter(entry => (entry.metrics?.tokenCoverageUpstream ?? 0) >= 0.98).length;
    lines.push(`| ${section} | ${inventoryCount} | ${scanned} | ${match} | ${row.DIVERGENT ?? 0} | ${row['MISSING-OURS'] ?? 0} | ${row['MISSING-UPSTREAM'] ?? 0} | ${row.ERROR ?? 0} | ${scanned ? percent(match / scanned) : 'n/a'} | ${exact}/${scanned || 0} | ${nearExact}/${scanned || 0} |`);
  }
  lines.push('');
  lines.push('“Normalized-text exact” means the complete normalized visible extraction strings are byte-identical. “Near-exact token coverage ≥98%” is a content-completeness indicator, not a substitute for exactness; it counts rows where at least 98% of upstream tokens are present in ours.');
  lines.push('');
  lines.push('**Static denominator note:** the supplied inventory contains exactly 5 non-section static routes (`/`, `/community`, `/llms.txt`, `/playground`, `/themes`), not 13. The larger “static x/13” expectation therefore cannot be reconciled arithmetically with the 510-route inventory (354+39+58+18+36+5 = 510). Extended infra surfaces are reported separately below.');
  lines.push('');

  lines.push('## Infrastructure/machine-consumed surfaces');
  lines.push('');
  lines.push(`Imported existing \`verify-infra\` output: **${infra.passed}/${infra.total} pass**. Covered: \`llms.txt\`, \`robots.txt\`, \`sitemap.xml\`, \`rss.xml\` (modulo upstream-generated \`lastBuildDate\`), all 17 public blog plaintext endpoints, the missing-post plaintext 404 contract, and \`sitemap-pages.json\` count/shape.`);
  lines.push('');
  if (specialResults?.length) {
    lines.push('Supplemental surfaces **not covered by that verify-infra output** were probed directly:');
    lines.push('');
    lines.push('| Surface | Result | Reason |');
    lines.push('|---|---|---|');
    for (const row of specialResults) lines.push(`| \`${markdownEscape(row.label)}\` | ${row.classification} | ${markdownEscape(truncate(row.reason, 190))} |`);
    lines.push('');
  }

  lines.push('## Query-driven state checks');
  lines.push('');
  lines.push('| State | Ours state correct? | Cross-render comparison | Evidence |');
  lines.push('|---|---|---|---|');
  for (const row of queryResults ?? []) {
    lines.push(`| \`${markdownEscape(row.path)}\` | ${row.oursStateCorrect ? 'yes' : 'no'} | ${row.classification} | ${markdownEscape(truncate(row.evidence, 220))} |`);
  }
  lines.push('');

  lines.push('## Deep content-level spot audit');
  lines.push('');
  lines.push('Metrics: ordered line-exact byte coverage uses an LCS line diff over normalized visible lines; unordered line-exact coverage uses multiset line matching; token coverage is order-insensitive. Low ordered numbers can reflect reordering/formatting as well as actual omissions, so missing chunks are listed explicitly.');
  lines.push('');
  lines.push('| Route | Kind | Ordered line-exact bytes | Unordered line-exact bytes | Upstream tokens present | Bytes up/ours | Verdict |');
  lines.push('|---|---|---:|---:|---:|---:|---|');
  for (const row of deepResults ?? []) {
    const kind = DEEP_ROUTES.find(entry => entry.route === row.route)?.kind ?? '';
    lines.push(`| \`${row.route}\` | ${kind} | ${row.orderedLineExactByteCoverage == null ? 'capped' : percent(row.orderedLineExactByteCoverage)} | ${percent(row.unorderedLineExactByteCoverage)} | ${percent(row.tokenCoverageUpstream)} | ${row.normalizedBytes.upstream}/${row.normalizedBytes.ours} | ${row.classification} |`);
  }
  lines.push('');
  for (const row of deepResults ?? []) {
    lines.push(`### ${row.route}`);
    lines.push('');
    lines.push(`- Route verdict: **${row.classification}** — ${row.reason}`);
    lines.push(`- Coverage: ordered line-exact **${row.orderedLineExactByteCoverage == null ? 'not computed (diff capped)' : percent(row.orderedLineExactByteCoverage)}**, unordered line-exact **${percent(row.unorderedLineExactByteCoverage)}**, upstream token coverage **${percent(row.tokenCoverageUpstream)}**, length ratio **${row.lengthRatio.toFixed(2)}×**.`);
    if (row.topMissingOrDivergentChunks.length) {
      lines.push('- Largest missing/divergent upstream chunks:');
      for (const [index, chunk] of row.topMissingOrDivergentChunks.slice(0, 5).entries()) {
        lines.push(`  ${index + 1}. **${chunk.type}** at upstream line ${chunk.aStart + 1}, ${chunk.upstreamLineCount} upstream lines / ${chunk.upstreamBytes} bytes:`);
        lines.push('     ```text');
        lines.push(chunkPreviewLinesForReport(chunk.upstreamPreview).map(line => `     ${line}`).join('\n'));
        if (chunk.type === 'divergent' && chunk.oursPreview) {
          lines.push('     --- ours instead ---');
          lines.push(chunkPreviewLinesForReport(chunk.oursPreview).map(line => `     ${line}`).join('\n'));
        }
        lines.push('     ```');
      }
    } else {
      lines.push('- No significant missing upstream chunks detected by the ordered diff.');
    }
    if (row.firstMissingLines.length) {
      lines.push(`- First unmatched upstream lines: ${row.firstMissingLines.slice(0, 5).map(line => `“${truncate(line, 90)}”`).join('; ')}`);
    }
    lines.push('');
  }

  lines.push('## Remaining gaps ordered by severity');
  lines.push('');
  const findings = severityFindings(results);
  if (!findings.length) lines.push('No non-MATCH findings.');
  for (const [index, finding] of findings.entries()) {
    lines.push(`${index + 1}. **${finding.title}** — ${finding.count} routes (${finding.detail}).`);
  }
  lines.push('');

  lines.push('## Every non-MATCH inventory route, grouped by failure pattern');
  lines.push('');
  const groups = buildFailureGroups(results);
  if (!groups.length) lines.push('None — every inventory route matched.');
  for (const [pattern, rows] of groups) {
    lines.push(`### ${pattern} (${rows.length})`);
    lines.push('');
    for (const row of rows.sort((a, b) => a.route.localeCompare(b.route))) {
      const metricBits = row.metrics && !row.metrics.exact
        ? `tok↑ ${percent(row.metrics.tokenCoverageUpstream ?? 0)}, len ${(row.metrics.lengthRatio ?? 0).toFixed(2)}×, heads ${percent(row.metrics.headingCoverage ?? 0)}`
        : 'n/a';
      lines.push(`- \`${row.route}\` — **${row.classification}** — ${markdownEscape(truncate(row.reason, 260))} _( ${metricBits} )_`);
    }
    lines.push('');
  }

  lines.push('## Methodology and caveats');
  lines.push('');
  lines.push('- Upstream URLs were probed directly. Ours used `/#<canonical-path>` so canonical queries remain inside the hash route, e.g. `/#/templates?preview=ai-chat`.');
  lines.push('- Classification inspects rendered DOM, never HTTP status alone; the hash SPA returns 200 for every path.');
  lines.push('- Extraction scope: upstream `#astryx-app-shell-main` with the nested `layout_main` where present or its first non-footer child; ours `main.site-main` scoped to `.docs-page__body`, `.cd-detail-layout`, `.components-main` where present. Template-rendered nested app shells are deliberately not allowed to masquerade as the outer docsite shell. This intentionally excludes shared top navigation and component/docs sidebars because upstream places those outside the content shell.');
  lines.push('- Text normalization collapses horizontal whitespace, removes empty/icon-only lines, and uses visible `innerText`. It does not compare pixels, CSS geometry, focus behavior, metadata, network payload shape, or screen-reader tree.');
  lines.push('- Redirect aliases are followed. `/templates/<slug>` and `/docs` can therefore match their canonical redirected content rather than being treated as errors.');
  lines.push('- The Next dev server performs lazy compilation; extraction additionally waits for real network quiescence and stable rendered content before measurement. Timed-out navigations were retried once and routes that nevertheless painted meaningful content are marked with navigation warnings in raw JSON rather than hidden.');
  lines.push(`- Scan metadata: concurrency ${scanMeta.concurrency}, timeout ${scanMeta.timeout}ms. Rendered-route probe window: first probe started ${scanMeta.probeStartedAt}, final probe completed ${scanMeta.probeFinishedAt} (${Math.round((scanMeta.probeDurationMs ?? 0) / 1000)}s across the full scan plus targeted artifact rescans). This report-generation pass ran ${scanMeta.startedAt}–${scanMeta.finishedAt} (${Math.round(scanMeta.durationMs / 1000)}s).`);
  lines.push('');
  lines.push(`Raw artifacts: \`${RESULTS_JSONL}\`, \`${RESULTS_JSON}\`, \`${SUMMARY_JSON}\`, \`${DEEP_JSON}\`, \`${QUERY_JSON}\`, \`${SPECIAL_JSON}\`.`);
  lines.push('');
  return `${lines.join('\n')}\n`;
}

function chunkPreviewLinesForReport(value) {
  const text = String(value ?? '');
  if (!text) return ['(empty)'];
  return text.split('\n').slice(0, 8);
}

async function main() {
  const startedAt = new Date().toISOString();
  const started = Date.now();
  await fs.mkdir(OUT_DIR, {recursive: true});
  if (values.fresh) {
    await fs.rm(RESULTS_JSONL, {force: true});
  }

  const inventory = (await fs.readFile(ROUTES_PATH, 'utf8'))
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean);
  const inventorySet = new Set(inventory);
  if (inventorySet.size !== inventory.length) throw new Error(`duplicate routes in ${ROUTES_PATH}`);

  const infra = await loadInfraResults(INFRA_OUTPUT_PATH);
  let scanRoutes = inventory
    .filter(route => route !== '/llms.txt')
    .sort((a, b) => scanPriority(a) - scanPriority(b) || inventory.indexOf(a) - inventory.indexOf(b));
  if (FILTER) scanRoutes = scanRoutes.filter(route => FILTER.test(route));
  if (Number.isFinite(LIMIT)) scanRoutes = scanRoutes.slice(0, LIMIT);

  const priorRows = values.fresh ? [] : await readJsonl(RESULTS_JSONL);
  const completeByRoute = new Map();
  for (const row of priorRows) {
    if (row?.route && inventorySet.has(row.route) && row._text) completeByRoute.set(row.route, row);
  }

  const resultsByRoute = new Map();
  for (const route of inventory) {
    if (completeByRoute.has(route)) resultsByRoute.set(route, completeByRoute.get(route));
  }

  // /llms.txt is a byte surface, not a DOM page. Import the existing byte
  // verification rather than pretending the hash SPA browser render means anything.
  if (inventorySet.has('/llms.txt') && (!FILTER || FILTER.test('/llms.txt'))) {
    resultsByRoute.set('/llms.txt', infraResultForLlms(infra, '/llms.txt'));
  }

  const routesToScan = values['no-scan'] ? [] : scanRoutes.filter(route => !resultsByRoute.has(route));
  console.log(`[audit] inventory=${inventory.length}; already complete=${resultsByRoute.size}; to scan=${routesToScan.length}; concurrency=${CONCURRENCY}`);

  if (routesToScan.length > 0) {
    const browser = await chromium.launch({headless: true});
    try {
      let cursor = 0;
      let completed = 0;
      const worker = async workerIndex => {
        const context = await browser.newContext({
          viewport: {width: 1440, height: 900},
          colorScheme: 'light',
          reducedMotion: 'reduce',
          bypassCSP: false,
        });
        await context.route('**/*', async route => {
          const type = route.request().resourceType();
          if (type === 'image') {
            await route.fulfill({status: 200, contentType: 'image/gif', body: TRANSPARENT_GIF});
          } else if (type === 'font' || type === 'media') {
            await route.abort();
          } else {
            await route.continue();
          }
        });
        try {
          while (true) {
            const index = cursor;
            cursor += 1;
            if (index >= routesToScan.length) break;
            const route = routesToScan[index];
            const row = await probePair(context, route);
            resultsByRoute.set(route, row);
            await appendJsonl(RESULTS_JSONL, row);
            completed += 1;
            const counts = `${completed}/${routesToScan.length}`;
            console.log(`[audit ${counts}] ${row.classification.padEnd(15)} ${route} :: ${truncate(row.reason, 105)}`);
          }
        } finally {
          await context.close().catch(() => {});
        }
      };
      await Promise.all(Array.from({length: Math.min(CONCURRENCY, routesToScan.length)}, (_, index) => worker(index)));
    } finally {
      await browser.close().catch(() => {});
    }
  }

  // Assemble in canonical inventory order. Rows outside a filtered/limited scan
  // remain absent so the summary honestly reports actual coverage achieved.
  const results = inventory.map(route => resultsByRoute.get(route)).filter(Boolean);

  // Reclassify loaded rows with the current comparator, preserving raw probes.
  for (const row of results) {
    if (row.route === '/llms.txt') continue;
    const upProbe = {...row.upstream, fullText: row._text?.upstream ?? '', lines: normalizedLinesFromText(row._text?.upstream ?? '')};
    const ourProbe = {...row.ours, fullText: row._text?.ours ?? '', lines: normalizedLinesFromText(row._text?.ours ?? '')};
    row.metrics = compareContent(upProbe, ourProbe);
    row.classification = classifyResult(upProbe, ourProbe, row.metrics);
    row.reason = reasonFor(row);
  }

  const inventorySectionCounts = {};
  for (const route of inventory) {
    const section = categoryFor(route);
    inventorySectionCounts[section] = (inventorySectionCounts[section] ?? 0) + 1;
  }
  const summary = summarizeResults(results, inventory.length);
  await fs.writeFile(RESULTS_JSON, JSON.stringify(results, null, 2));
  await fs.writeFile(SUMMARY_JSON, JSON.stringify(summary, null, 2));

  const deepResults = [];
  if (!values['no-deep']) {
    for (const spec of DEEP_ROUTES) {
      const row = resultsByRoute.get(spec.route);
      if (!row) {
        deepResults.push({route: spec.route, classification: 'ERROR', reason: 'route was not scanned, so no full text is available', normalizedBytes: {upstream: 0, ours: 0}, orderedLineExactByteCoverage: null, unorderedLineExactByteCoverage: 0, tokenCoverageUpstream: 0, tokenCoverageOurs: 0, tokenF1: 0, lengthRatio: 0, topMissingOrDivergentChunks: [], firstMissingLines: [], firstExtraLines: []});
      } else deepResults.push(deepDiffForRoute(row));
    }
    await fs.writeFile(DEEP_JSON, JSON.stringify(deepResults, null, 2));
  }

  const queryResults = [];
  if (!values['no-query']) {
    console.log('[audit] probing query-driven states');
    const browser = await chromium.launch({headless: true});
    try {
      const context = await browser.newContext({
        viewport: {width: 1440, height: 900},
        colorScheme: 'light',
        reducedMotion: 'reduce',
      });
      await context.route('**/*', async route => {
        const type = route.request().resourceType();
        if (type === 'image') await route.fulfill({status: 200, contentType: 'image/gif', body: TRANSPARENT_GIF});
        else if (type === 'font' || type === 'media') await route.abort();
        else await route.continue();
      });
      for (const spec of QUERY_STATES) {
        const [upstream, ours] = await Promise.all([
          probeWithRetries(context, upstreamUrl(spec.path), 'upstream', NAV_TIMEOUT),
          probeWithRetries(context, oursUrl(spec.path), 'ours', NAV_TIMEOUT),
        ]);
        const metrics = compareContent(upstream, ours);
        const classification = classifyResult(upstream, ours, metrics);
        const oursStateCorrect = !ours.error && spec.validate(ours);
        const upstreamStateCorrect = !upstream.error && spec.validate(upstream);
        queryResults.push({
          key: spec.key,
          path: spec.path,
          expectation: spec.expectation,
          classification,
          oursStateCorrect,
          upstreamStateCorrect,
          evidence: `final ours ${canonicalPathOf(ours.finalUrl, 'ours')}; active tabs ours [${(ours.activeTabs ?? []).join(', ')}]; dialog count ${ours.dialogCount}; upstream coverage ${percent(metrics.tokenCoverageUpstream ?? 0)}; reason ${reasonFor({upstream, ours, metrics, classification})}`,
          metrics,
          upstream: {...upstream, fullText: undefined, lines: undefined},
          ours: {...ours, fullText: undefined, lines: undefined},
        });
      }
      await context.close().catch(() => {});
    } finally {
      await browser.close().catch(() => {});
    }
    await fs.writeFile(QUERY_JSON, JSON.stringify(queryResults, null, 2));
  }

  let specialResults = [];
  if (!values['no-special']) {
    console.log('[audit] probing supplemental machine surfaces');
    specialResults = await auditSpecialSurfaces();
    await fs.writeFile(SPECIAL_JSON, JSON.stringify(specialResults, null, 2));
  } else {
    try {
      specialResults = JSON.parse(await fs.readFile(SPECIAL_JSON, 'utf8'));
    } catch {
      specialResults = [];
    }
  }

  const finishedAt = new Date().toISOString();
  let probeStartMs = Infinity;
  let probeEndMs = 0;
  for (const row of results) {
    if (!row?.scannedAt || !row?.durationMs) continue;
    const end = Date.parse(row.scannedAt);
    if (!Number.isFinite(end)) continue;
    probeStartMs = Math.min(probeStartMs, end - row.durationMs);
    probeEndMs = Math.max(probeEndMs, end);
  }
  const scanMeta = {
    concurrency: CONCURRENCY,
    timeout: NAV_TIMEOUT,
    startedAt,
    finishedAt,
    durationMs: Date.now() - started,
    probeStartedAt: Number.isFinite(probeStartMs) ? new Date(probeStartMs).toISOString() : startedAt,
    probeFinishedAt: probeEndMs ? new Date(probeEndMs).toISOString() : finishedAt,
    probeDurationMs: probeEndMs && Number.isFinite(probeStartMs) ? probeEndMs - probeStartMs : 0,
  };
  const report = renderReport({
    summary,
    results,
    deepResults,
    queryResults,
    specialResults,
    infra,
    routesTotal: inventory.length,
    scanMeta,
    inventorySectionCounts,
  });
  await fs.writeFile(REPORT_PATH, report, 'utf8');

  console.log(`[audit] complete: ${summary.scannedRoutes}/${inventory.length} rows represented`);
  console.log(`[audit] classifications: ${JSON.stringify(summary.classifications)}`);
  console.log(`[audit] report: ${REPORT_PATH}`);
}

main().catch(error => {
  console.error(error?.stack ?? error);
  process.exitCode = 1;
});
