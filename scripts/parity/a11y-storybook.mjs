// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue Storybook adapter for the Astryx 0.7.17 accessibility audit.
//
// The audit scans a STATIC build of the Vue playground: vite dev-server
// scanning (still available as `--dev-server` for story debugging) made every
// story pay the lazy transform of the whole app module graph, so a cold or
// concurrently-edited tree produced `page.goto` / readiness timeouts that had
// nothing to do with axe findings. Static chunks are immutable for the whole
// run, so the report always describes one coherent snapshot; the snapshot's
// provenance (tree digest, build mode, dist content hash) is written into the
// report and into shard files.
process.env.VITE_CONFIG_NATIVE_IGNORE_WARNING ??= 'true';
import {AxeBuilder} from '@axe-core/playwright';
import {existsSync} from 'node:fs';
import {mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {chromium} from 'playwright';
import {createServer, preview} from 'vite';
import baselineTools from './a11y-baseline.cjs';
import offlineMedia from './a11y-offline-media.cjs';
import shardTools from './a11y-shards.cjs';
import {buildStorybookSnapshot, distContentHash, looksLikeBuiltStorybook} from './a11y-story-snapshot.mjs';
import {mergeStoryShards, pinnedStoryIdentities, readChangedStoryFiles, selectChangedStoryRoutes, workspaceDigest} from './a11y-story-workspace.mjs';

const {buildBaseline, diffAgainstBaseline, formatDiffSummary, formatResolvedWarning, storyKey} = baselineTools;
const {isRemoteImage, routeRemoteImages, STAND_IN_IMAGE} = offlineMedia;
const {SHARD_FILE_VERSION, parseShard, shardFile, shardItems} = shardTools;
const playground = fileURLToPath(new URL('../../apps/playground/', import.meta.url));
const workspace = resolve(playground, '..', '..');
const defaultViewport = {width: 1280, height: 720};
const storyRoot = '#storybook-root[data-storybook-fixture]';
const disabledRules = [
  'html-has-lang', 'document-title', 'landmark-one-main', 'page-has-heading-one', 'region',
];
const freezeCss = `
*, *::before, *::after {
  animation-duration: 0s !important;
  animation-delay: 0s !important;
  animation-iteration-count: 1 !important;
  transition-duration: 0s !important;
  transition-delay: 0s !important;
}
`;

const {values: options} = parseArgs({
  options: {
    components: {type: 'string'},
    stories: {type: 'string'},
    concurrency: {type: 'string', default: '1'},
    port: {type: 'string', default: '0'},
    output: {type: 'string', default: 'a11y-report.json'},
    'storybook-dir': {type: 'string'},
    baseline: {type: 'string'},
    'fail-on-new': {type: 'boolean'},
    'update-baseline': {type: 'boolean'},
    'ready-selector': {type: 'string'},
    'changed-story-files': {type: 'string'},
    'covered-components': {type: 'string'},
    shard: {type: 'string'},
    'shard-output': {type: 'string'},
    'merge-shards': {type: 'string'},
    'require-full': {type: 'boolean'},
    'dev-server': {type: 'boolean'},
  },
});

function split(value, lowercase = false) {
  if (value === undefined) return undefined;
  const parts = value.split(',').map(part => part.trim()).filter(Boolean);
  return [...new Set(lowercase ? parts.map(part => part.toLowerCase()) : parts)].sort();
}
const concurrency = Number(options.concurrency);
const port = Number(options.port);
const shard = options.shard === undefined ? undefined : parseShard(options.shard);
const components = split(options.components, true);
const stories = split(options.stories);
const coveredComponents = split(options['covered-components'], true) ?? [];
const changedStoryFiles = options['changed-story-files'];
if (stories && stories.length === 0) throw new Error('--stories requires at least one story ID.');
if (changedStoryFiles !== undefined && (components || stories)) {
  throw new Error('--changed-story-files selects its own stories; omit --components and --stories.');
}
if (coveredComponents.length && changedStoryFiles === undefined) {
  throw new Error('--covered-components requires --changed-story-files.');
}
if (Boolean(shard) !== Boolean(options['shard-output'])) {
  throw new Error('--shard and --shard-output must be given together.');
}
if (shard && options['merge-shards']) {
  throw new Error('Choose either --shard or --merge-shards.');
}
if (options['require-full'] && (shard || components || stories || changedStoryFiles !== undefined || options['ready-selector'] !== undefined)) {
  throw new Error('--require-full needs an unfiltered scan or merge with the default readiness criteria.');
}
if (!Number.isInteger(concurrency) || concurrency < 1) {
  throw new Error('--concurrency must be a positive integer.');
}
if (!Number.isInteger(port) || port < 0 || port > 65535) {
  throw new Error('--port must be an integer from 0 to 65535.');
}
if ((options['update-baseline'] || options['fail-on-new']) && !options.baseline) {
  throw new Error('--update-baseline and --fail-on-new require --baseline.');
}
if (options['update-baseline'] && options['fail-on-new']) {
  throw new Error('Choose either --update-baseline or --fail-on-new.');
}
if (options['dev-server'] && options['storybook-dir']) {
  throw new Error('Choose either --dev-server or --storybook-dir.');
}
if (options['dev-server'] && options['merge-shards']) {
  throw new Error('--merge-shards does not scan; omit --dev-server.');
}

/** Snapshot identity helpers shared with the RTL audit (a11y-story-snapshot.mjs). */
function buildSnapshot() {
  return buildStorybookSnapshot({playground, workspace});
}
async function saveJson(file, value) {
  const destination = resolve(file);
  await mkdir(dirname(destination), {recursive: true});
  await writeFile(destination, JSON.stringify(value, null, 2) + '\n');
}

async function readBaseline(file) {
  try {
    return JSON.parse(await readFile(resolve(file), 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

async function loadStoryRoutes(context, origin, scope) {
  const page = await context.newPage();
  try {
    const identities = await pinnedStoryIdentities(workspace);
    // Resolve routes from a deliberately empty same-origin shell. Navigating
    // to the playground index here made route resolution pay for the whole
    // application before the catalog's first dynamic import; on a cold or busy
    // dev server that was a page.goto/readiness timeout unrelated to axe.
    await page.goto(new URL('/__syntrofic_a11y_story_resolution__', origin).href, {waitUntil: 'domcontentloaded'});
    return await page.evaluate(async ({components, stories, identities}) => {
      // Import the same catalog and lazy Vue modules used by the actual preview.
      const modulePath = '/src/website/pages/storybook/storyCatalog.ts';
      const catalog = await import(modulePath);
      const wantedComponents = new Set(components);
      const seenComponents = new Set();
      const wantedStories = new Set(stories);
      const seenStories = new Set();
      const routes = new Map();
      // A component whose fixture modules fail to load (a broken import chain
      // anywhere upstream) must not take the whole audit down with it: its
      // stories are recorded as resolution errors, everything else still scans,
      // and the run fails incomplete with a partial report instead of dying
      // with no artifact at all.
      const resolutionErrors = [];
      const chartOwners = {
        ChartsChartAxis: 'ChartAxis', ChartsChartGrid: 'ChartGrid',
        ChartsLegend: 'ChartLegend', ChartsSwatch: 'ChartSwatch', ChartsTooltip: 'ChartTooltip',
      };
      for (const subject of catalog.storyComponents) {
        const component = subject.name;
        const packageName = ['Charts', 'RichText', 'Vega'].includes(subject.group)
          ? subject.group.toLowerCase()
          : subject.lab ? 'lab' : 'core';
        const publicComponent = packageName === 'charts' ? chartOwners[component] ?? 'Chart' : component;
        const localChartName = packageName === 'charts' ? component.toLowerCase() : undefined;
        const groups = catalog.componentStoryGroups(component);
        const matching = groups.flatMap(group => {
          const file = group.path.slice('apps/storybook/stories/'.length, -'.stories.tsx'.length);
          return group.stories.flatMap(name => {
            const storyId = file + '/' + name;
            const upstream = identities[storyId];
            const owner = upstream.owner ?? packageName + '/' + publicComponent;
            const ownerKey = owner.toLowerCase();
            const componentKey = ownerKey.split('/').at(-1);
            if (components && !wantedComponents.has(componentKey) && !wantedComponents.has(ownerKey) &&
              !wantedComponents.has(localChartName)) return [];
            if (stories && !wantedStories.has(storyId) && !wantedStories.has(upstream.id)) return [];
            return [{group, name, storyId, upstream, owner, ownerKey, componentKey}];
          });
        });
        if (!matching.length) continue;
        let fixtures;
        try {
          ({fixtures} = await catalog.loadStoryGroup(component));
        } catch (error) {
          resolutionErrors.push({
            component,
            kind: 'story-resolution',
            storyIds: [...new Set(matching.map(({storyId}) => storyId))].sort(),
            error: String(error && error.message || error).split('\n')[0].slice(0, 300),
          });
          continue;
        }
        const owned = new Set();
        for (const {group, name, storyId, upstream, owner, ownerKey, componentKey} of matching) {
          if (owned.has(storyId)) continue;
          owned.add(storyId);
          const fixture = catalog.portedStory(fixtures, group.path, name);
          if (!fixture) continue;
          seenComponents.add(componentKey);
          seenComponents.add(ownerKey);
          if (localChartName) seenComponents.add(localChartName);
          const fixtureName = catalog.fixtureRouteName(fixture);
          const settings = new URLSearchParams({viewportFrame: '1'});
          const existing = routes.get(storyId);
          if (existing) {
            if (!existing.owners.includes(owner)) existing.owners.push(owner);
            if (fixture.localSource && !existing.sourceModules.includes(fixture.localSource)) {
              existing.sourceModules.push(fixture.localSource);
            }
            continue;
          }
          routes.set(storyId, {
            component, owners: [owner], storyId, fixtureName,
            story: catalog.fixtureLabel(fixture),
            path: catalog.storyCanvasPath(component, fixtureName, settings),
            publishedId: upstream.id,
            viewport: fixture.viewport,
            upstreamPath: group.path,
            legacyStoryKey: upstream.legacyStoryKey,
            legacyAliases: upstream.legacyAliases,
            sourceModules: fixture.localSource ? [fixture.localSource] : [],
          });
          seenStories.add(storyId);
          seenStories.add(upstream.id);
        }
      }
      const unresolvedComponents = [...wantedComponents].filter(key => !seenComponents.has(key));
      const unresolvedStories = [...wantedStories].filter(id => !seenStories.has(id));
      const errorStories = new Set(resolutionErrors.flatMap(({storyIds}) => storyIds));
      const failedKeys = new Set(resolutionErrors.flatMap(({component}) => {
        const lower = component.toLowerCase();
        return [lower, `core/${lower}`, `lab/${lower}`, `charts/${lower}`, `richtext/${lower}`, `vega/${lower}`];
      }));
      if (unresolvedComponents.length) {
        // A filter naming a component whose fixtures never loaded is a
        // resolution failure, not a typo; it is already recorded.
        const genuinelyUnknown = unresolvedComponents.filter(key => !failedKeys.has(key));
        if (genuinelyUnknown.length) throw new Error('Unknown components: ' + genuinelyUnknown.join(', '));
      }
      if (unresolvedStories.length) {
        const unexplained = unresolvedStories.filter(id => !errorStories.has(id));
        if (unexplained.length) throw new Error('Unknown Vue stories in the selected component scope: ' + unexplained.join(', '));
      }
      if (!routes.size && !resolutionErrors.length) throw new Error('The selected component scope has no Vue stories.');
      if (!components && !stories) {
        const expected = catalog.officialStoryGroups.flatMap(group => {
          const file = group.path.slice('apps/storybook/stories/'.length, -'.stories.tsx'.length);
          return group.stories.map(name => file + '/' + name);
        });
        const missing = expected.filter(id => !seenStories.has(id) && !errorStories.has(id));
        if (missing.length) throw new Error('Fixed-version stories without a runnable Vue route: ' + missing.join(', '));
      }
      return {routes: [...routes.values()], resolutionErrors};
    }, {components: scope.components, stories: scope.stories, identities});
  } finally {
    await page.close();
  }
}

async function settleLayout(page) {
  await page.evaluate(async () => {
    await document.fonts?.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  let previous;
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const geometry = await page.locator(storyRoot).evaluate(root =>
      Array.from(root.querySelectorAll('*'), node => {
        const {x, y, width, height} = node.getBoundingClientRect();
        return [x, y, width, height, node.scrollWidth, node.scrollHeight].map(Math.round).join(',');
      }).join('|'));
    if (previous === geometry) return;
    previous = geometry;
    await page.waitForTimeout(25);
  }
}

async function openAuditPage(context, origin) {
  const page = await context.newPage();
  const session = await context.newCDPSession(page);
  session.on('Fetch.requestPaused', event => {
    const request = {url: event.request.url, resourceType: event.resourceType.toLowerCase()};
    const requestId = event.requestId;
    const answer = isRemoteImage(request, origin)
      ? session.send('Fetch.fulfillRequest', {
        requestId,
        responseCode: 200,
        responseHeaders: [{name: 'Content-Type', value: 'image/svg+xml'}],
        body: STAND_IN_IMAGE.toString('base64'),
      })
      : session.send('Fetch.continueRequest', {requestId});
    void answer.catch(() => {}); // A navigation may cancel the request before the reply.
  });
  // Intercept image loads only. Playwright context routing disables the HTTP
  // cache for the entire session, including the published site bundles.
  await session.send('Fetch.enable', {patterns: ['Image', 'XHR', 'Fetch'].map(resourceType => ({resourceType}))});
  return page;
}

function hasCrossOriginFrame(page, origin) {
  return page.frames().some(frame => {
    if (!/^https?:\/\//u.test(frame.url())) return false;
    return new URL(frame.url()).origin !== new URL(origin).origin;
  });
}

async function scanStory(page, origin, route, scanCrossOrigin = false, scanMode = 'static') {
  const errors = [];
  const onPageError = error => errors.push(error.message);
  const onConsole = message => {
    if (message.type() === 'error' && /^Story .+ failed to (replay|render)\b/.test(message.text())) errors.push(message.text());
  };
  page.on('pageerror', onPageError);
  page.on('console', onConsole);
  try {
    await page.setViewportSize(route.viewport ?? defaultViewport);
    const target = scanMode === 'static'
      ? `/storybook/iframe.html?${new URLSearchParams({id: route.publishedId, viewMode: 'story', viewportFrame: '1'})}`
      : `#${route.path}`;
    // The static host serves built chunks in milliseconds, so 30s of headroom
    // only ever fires under real machine load or a genuinely stuck renderer —
    // exactly what the retry in scanRoutes is for. The dev-server mode keeps
    // the same budget: a lazy transform that needs longer is a sign to scan
    // the static build instead, not to wait longer.
    await page.goto(new URL(target, origin).href, {waitUntil: 'domcontentloaded', timeout: 30000});
    await page.waitForFunction(({selector, name}) => {
      const root = document.querySelector(selector);
      return root?.getAttribute('data-storybook-fixture') === name &&
        !root.querySelector('[data-storybook-play-state="pending"]');
    }, {selector: storyRoot, name: route.fixtureName}, {polling: 100, timeout: 30000});
    const root = page.locator(storyRoot);
    if (await root.locator('[data-storybook-render-error], [data-storybook-play-state="error"]').count()) {
      throw new Error('The Vue story failed to render or replay.');
    }
    if (options['ready-selector']) {
      await page.locator(options['ready-selector']).first().waitFor({state: 'visible', timeout: 5000});
    }
    await settleLayout(page);
    if (!scanCrossOrigin && hasCrossOriginFrame(page, origin)) return null;
    const {violations} = await new AxeBuilder({page})
      .disableRules(disabledRules)
      .exclude('.storybook-fullscreen__actions')
      .analyze();
    console.log(`${route.owners.join(', ')} / ${route.story}: ${violations.length} issues`);
    return violations;
  } catch (error) {
    const details = errors.length ? ` Browser errors: ${[...new Set(errors)].join('; ')}` : '';
    throw new Error(`Accessibility scan failed for ${route.owners.join(', ')} / ${route.storyId}: ${error.message}${details}`, {cause: error});
  } finally {
    page.off('pageerror', onPageError);
    page.off('console', onConsole);
  }
}

function reportFor(routes, results, scope) {
  const components = Object.create(null);
  const auditedStories = [];
  const ownerStoryRoutes = Object.create(null);
  const ownerStoryKeys = Object.create(null);
  const legacyStoryOwners = Object.create(null);
  const legacyBaselineAliases = Object.create(null);
  let totalViolations = 0;
  for (const [index, route] of routes.entries()) {
    const {component, owners, story, storyId, publishedId, legacyAliases} = route;
    const violations = results[index];
    const legacyStoryKey = route.legacyStoryKey ?? storyKey(component, story);
    const result = components[component] ??= {storiesAudited: 0, violations: [], storyDetails: []};
    result.storiesAudited += 1;
    legacyStoryOwners[legacyStoryKey] ??= [];
    for (const owner of owners) {
      const key = storyKey(owner, storyId);
      (ownerStoryRoutes[owner] ??= []).push(storyId);
      (ownerStoryKeys[owner] ??= []).push(key);
      legacyStoryOwners[legacyStoryKey].push(key);
      for (const alias of legacyAliases) (legacyBaselineAliases[alias] ??= []).push(key);
      auditedStories.push({owner, storyId, publishedId, legacyStoryKey});
    }
    if (!violations.length) continue;
    totalViolations += violations.length;
    result.storyDetails.push({story, storyId, violations});
    for (const violation of violations) {
      let rule = result.violations.find(entry => entry.id === violation.id);
      if (!rule) {
        const {id, impact, description, help, helpUrl, tags} = violation;
        rule = {id, impact, description, help, helpUrl, tags, storyCount: 0, totalNodes: 0, stories: [], nodes: []};
        result.violations.push(rule);
      }
      rule.storyCount += 1;
      rule.totalNodes += violation.nodes.length;
      rule.stories.push(story);
      rule.nodes.push(...violation.nodes.slice(0, 3 - rule.nodes.length).map(({html, target}) => ({
        html: html.slice(0, 200), target,
      })));
    }
  }
  return {
    requestedStories: scope.stories ?? (scope.changedFiles ? routes.map(route => route.storyId) : []),
    readySelector: scope.readySelector,
    ownerStoryRoutes, ownerStoryKeys, auditedStories, legacyStoryOwners, legacyBaselineAliases,
    auditedStoryKeys: auditedStories.map(({owner, storyId}) => storyKey(owner, storyId)),
    components,
    summary: {componentsAudited: Object.keys(components).length, totalViolations, auditedAt: new Date().toISOString()},
  };
}

function shardPayload(routes, results, provenance) {
  const selected = shardItems(routes, shard);
  // Only completed stories receive entries. A shard with scan errors is
  // deliberately incomplete: mergeA11yShards will refuse it, while CI can
  // still upload the file and show exactly which stories were measured.
  const violationsByStory = selected
    .map(({storyId}, index) => [storyId, results[index]])
    .filter(([, violations]) => Array.isArray(violations));
  return {
    ...shardFile({
      storyIds: routes.map(route => route.storyId),
      shard,
      storybookSha: provenance?.artifactSha ?? null,
      violationsByStory,
    }),
    // Static scans still resolve route/viewport metadata from source. This is
    // part of the shard-to-shard scan input even though it is not part of the
    // built artifact identity itself.
    resolutionSha: provenance?.treeDigestAtResolution ?? null,
  };
}

async function applyBaseline(report) {
  if (!options.baseline) return;
  const existing = await readBaseline(options.baseline);
  if (options['update-baseline']) {
    await saveJson(options.baseline, buildBaseline(report, {existing}));
    console.log(`Baseline written to ${options.baseline}`);
    return;
  }
  const diff = diffAgainstBaseline(report, existing);
  const formatting = {baselinePath: options.baseline};
  console.log(formatDiffSummary(diff, formatting));
  if (process.env.GITHUB_ACTIONS === 'true') {
    const warning = formatResolvedWarning(diff, formatting);
    if (warning) console.log(warning);
  }
  if (options['fail-on-new'] && diff.newViolations.length) process.exitCode = 1;
}

/** How long to wait for a discarded page before letting browser shutdown reap it. */
async function closePageQuietly(page, waitMs = 5000) {
  let timer;
  await Promise.race([
    Promise.resolve().then(() => page.close()).catch(() => {}),
    new Promise(resolve => {
      timer = setTimeout(resolve, waitMs);
    }),
  ]);
  clearTimeout(timer);
}

function scanFailureKind(error) {
  const message = `${error?.message ?? ''}\n${error?.cause?.message ?? ''}`;
  if (error?.cause?.name === 'TimeoutError' || error?.name === 'TimeoutError' || /Timeout \d+ms exceeded/i.test(message)) {
    return 'readiness-timeout';
  }
  if (/failed to render or replay|failed to replay|failed to render/i.test(message)) return 'story-replay';
  if (/Target closed|browser.*closed|net::ERR|page\.goto/i.test(message)) return 'browser-infrastructure';
  return 'scan-error';
}

async function scanRoutes(context, origin, routes, scanMode) {
  const results = new Array(routes.length);
  const scanErrors = [];
  let next = 0;

  async function scanOnFreshPage(route) {
    // Independent stories must not inherit a browser target. Reusing one tab
    // made Chromium carry top-layer/dialog state from compact menu stories
    // into later popover stories; the resulting interaction timeout looked
    // like a story defect but depended on scan order. A fresh target per
    // story costs milliseconds next to the scan and makes ordering irrelevant.
    const page = await openAuditPage(context, origin);
    try {
      return await scanStory(page, origin, route, false, scanMode);
    } finally {
      await closePageQuietly(page);
    }
  }

  async function worker() {
    while (next < routes.length) {
      const index = next++;
      const route = routes[index];
      try {
        results[index] = await scanOnFreshPage(route).catch(async error => {
          if (error.cause?.name !== 'TimeoutError') throw error;
          console.warn(`Retrying accessibility readiness for ${route.storyId} after a browser timeout.`);
          return scanOnFreshPage(route);
        });
        if (results[index] === null) {
          // Chromium isolates cross-origin frames in separate targets.
          // Routes for those stories use the browser-wide image interceptor.
          const fallback = await context.browser().newContext({viewport: defaultViewport, reducedMotion: 'reduce'});
          let fallbackPage;
          try {
            await routeRemoteImages(fallback, origin);
            await initAuditDocument(fallback);
            fallbackPage = await fallback.newPage();
            results[index] = await scanStory(fallbackPage, origin, route, true, scanMode);
          } finally {
            if (fallbackPage) await closePageQuietly(fallbackPage);
            await fallback.close().catch(() => {});
          }
        }
      } catch (error) {
        const failure = {storyId: route.storyId, kind: scanFailureKind(error), message: error.message};
        scanErrors.push(failure);
        console.error(failure.message);
      }
    }
  }
  await Promise.all(Array.from({length: Math.min(concurrency, routes.length)}, worker));
  return {results, scanErrors};
}

async function initAuditDocument(context) {
  await context.addInitScript(css => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  }, freezeCss);
}

async function scanWorkspace(scope) {
  if (scope.components?.length === 0 || scope.changedFiles?.length === 0) {
    return {routes: [], results: []};
  }
  // Scan mode. Static is the default and the only mode CI should ever use:
  // the canvas comes from immutable built chunks. `--dev-server` keeps the
  // legacy hash-route scan against the live dev server for story debugging,
  // where slow transforms and file-watch invalidation are expected noise.
  const scanMode = options['dev-server'] ? 'dev-server' : 'static';
  const provenance = {scanMode};
  let snapshot = null;
  // The shard pin must name the artifact the audit actually read. In the
  // dev-server mode that is the live tree itself, so the digest is taken
  // before resolution touches any module; static modes pin the snapshot
  // identity instead (see below), because post-build tree edits cannot
  // corrupt immutable chunks.
  if (scanMode === 'dev-server') {
    provenance.treeDigestAtScanStart = await workspaceDigest(workspace);
    provenance.artifactSha = 'tree:' + provenance.treeDigestAtScanStart;
  }

  // Route resolution still reads source modules even when the canvas comes
  // from a static artifact. Pin that input separately; without it two scans
  // of one prebuilt dist could silently use different route/viewport metadata.
  const resolutionTreeDigestAtStart = scanMode === 'static' ? await workspaceDigest(workspace) : null;
  // The build takes minutes; the dev-server route resolution below takes most
  // of the same wall time, so they run concurrently. The digest comparisons
  // below are what make that parallelism trustworthy: resolution and build
  // must prove they read the same stable tree, otherwise the run fails
  // honestly instead of pairing routes from one tree with chunks from another.
  const buildJob = scanMode === 'static' && !options['storybook-dir']
    ? buildSnapshot()
    : null;
  // Errors surface when the job is awaited; this handler only keeps a
  // rejection that races an earlier failure from crashing the process.
  if (buildJob) buildJob.catch(() => {});

  const server = await createServer({
    root: playground,
    logLevel: 'warn',
    plugins: [{
      name: 'syntrofic-a11y-story-resolution-shell',
      configureServer(viteServer) {
        viteServer.middlewares.use('/__syntrofic_a11y_story_resolution__', (_request, response) => {
          response.statusCode = 200;
          response.setHeader('Content-Type', 'text/html;charset=utf-8');
          response.setHeader('Cache-Control', 'no-store');
          response.end('<!doctype html><html><head><meta charset="utf-8"><title>Vue story resolution</title></head><body></body></html>');
        });
      },
    }],
    optimizeDeps: {
      // Discovering dependencies while loading lazy stories invalidates modules
      // that are already in use by the audit page.
      noDiscovery: true,
      include: ['react', 'react-dom', 'react-dom/client', 'react-is', 'recharts'],
    },
    server: {host: '127.0.0.1', port, strictPort: true, open: false, ws: false},
    configFile: resolve(playground, 'vite.config.ts'),
  });
  let browser;
  let published;
  try {
    await server.listen();
    const address = server.httpServer?.address();
    if (!address || typeof address === 'string') throw new Error('The Vue preview server has no TCP address.');
    const origin = `http://127.0.0.1:${address.port}/`;
    browser = await chromium.launch();
    const context = await browser.newContext({viewport: defaultViewport, reducedMotion: 'reduce'});
    await initAuditDocument(context);
    // Route resolution uses the dev server once — the catalog only exists as
    // source. A transient transform race (a file edited mid-resolution, an
    // overloaded machine) is retried once on a fresh page before failing.
    let resolution;
    try {
      resolution = await loadStoryRoutes(context, origin, scope);
    } catch (firstError) {
      console.warn(`Retrying story route resolution: ${firstError.message.split('\n')[0]}`);
      resolution = await loadStoryRoutes(context, origin, scope);
    }
    if (scanMode === 'static') {
      const resolutionTreeDigestAtEnd = await workspaceDigest(workspace);
      if (resolutionTreeDigestAtEnd !== resolutionTreeDigestAtStart) {
        throw new Error('The source tree changed during accessibility story route resolution; the route metadata is not a coherent snapshot.');
      }
      provenance.treeDigestAtResolution = resolutionTreeDigestAtEnd;
    }
    const manifest = resolution.routes;
    const resolutionErrors = resolution.resolutionErrors;
    if (resolutionErrors.length) {
      console.warn(`${resolutionErrors.length} component(s) failed story route resolution: ${resolutionErrors.map(({component}) => component).join(', ')}`);
    }
    let canvasOrigin = origin;
    let scanDist = null;
    if (scanMode === 'static') {
      let dist = options['storybook-dir'] ? resolve(options['storybook-dir']) : null;
      if (dist) {
        if (!looksLikeBuiltStorybook(dist)) {
          throw new Error(`${dist} is not a built Vue storybook (missing storybook/iframe.html or index.json).`);
        }
        provenance.buildMode = 'prebuilt';
      } else {
        snapshot = await buildJob;
        if (snapshot.treeDigest !== provenance.treeDigestAtResolution) {
          throw new Error('The source tree changed while the storybook snapshot was building; resolved routes and built chunks do not describe the same tree.');
        }
        dist = snapshot.directory;
        provenance.buildMode = 'auto-build';
        provenance.buildAttempts = snapshot.attempts;
        provenance.treeDigestAtBuild = snapshot.treeDigest;
      }
      provenance.distSha = distContentHash(dist);
      // A shard scanning an auto-built snapshot pins the digest of the tree
      // the build and route resolution both read — every shard job building
      // the same checkout agrees on it even when build bytes are not
      // bit-reproducible. A foreign dist pins its own bytes; shard files also
      // carry the independent resolution-tree digest because route metadata
      // still comes from the checkout.
      provenance.artifactSha = provenance.treeDigestAtBuild
        ? 'tree:' + provenance.treeDigestAtBuild
        : 'dist:' + provenance.distSha;
      scanDist = dist;
      published = await preview({
        root: playground,
        configFile: resolve(playground, 'vite.config.ts'),
        logLevel: 'warn',
        build: {outDir: dist},
        preview: {
          host: '127.0.0.1', port: 0, strictPort: true,
          headers: {'Cache-Control': 'public, max-age=3600'},
        },
      });
      canvasOrigin = published.resolvedUrls?.local[0];
    }
    if (!canvasOrigin) throw new Error('The published Storybook server has no local URL.');
    const routes = scope.changedFiles ? selectChangedStoryRoutes(manifest, scope, server, workspace) : manifest;
    const selected = shard ? shardItems(routes, shard) : routes;
    if (shard) console.log(`Shard ${shard.index}/${shard.count}: ${selected.length} of ${routes.length} stories`);
    const scanned = await scanRoutes(context, canvasOrigin, selected, scanMode);
    if (scanDist) {
      const distShaAfter = distContentHash(scanDist);
      if (distShaAfter !== provenance.distSha) {
        throw new Error('The Vue storybook dist changed while the scan read it; no coherent accessibility snapshot exists. Use a fixed artifact or let the audit build its own snapshot.');
      }
    }
    return {routes, ...scanned, provenance, resolutionErrors};
  } finally {
    try {
      await browser?.close();
    } finally {
      await Promise.all([server.close(), published?.close()]);
      if (snapshot) await rm(snapshot.directory, {recursive: true, force: true}).catch(() => {});
      // A build that finishes after the scan already failed still needs its
      // temporary directory removed.
      if (buildJob && !snapshot) {
        buildJob.then(late => rm(late.directory, {recursive: true, force: true}).catch(() => {}), () => {});
      }
    }
  }
}

async function run() {
  const scope = {
    components,
    stories,
    changedFiles: changedStoryFiles === undefined ? undefined : await readChangedStoryFiles(changedStoryFiles),
    coveredComponents,
    readySelector: options['ready-selector'] ?? null,
  };
  const merge = options['merge-shards'];
  const {routes, results, scanErrors = [], provenance, resolutionErrors = []} = merge
    ? mergeStoryShards(merge, scope)
    : await scanWorkspace(scope);
  if (scanErrors.length || resolutionErrors.length) {
    const selected = shard ? shardItems(routes, shard) : routes;
    const completedRoutes = selected.filter((_, index) => Array.isArray(results[index]));
    const report = reportFor(completedRoutes, results.filter(Array.isArray), scope);
    await saveJson(options.output, {
      ...report, scanErrors, resolutionErrors, plannedStories: selected.length,
      ...(provenance ? {provenance} : {}),
    });
    let details = options.output;
    if (shard) {
      // The artifact upload step runs even when this process exits nonzero.
      // Preserve the partial shard there too; the merge will reject it as
      // incomplete rather than treating missing stories as clean results.
      await saveJson(options['shard-output'], {
        ...shardPayload(routes, results, provenance),
        incomplete: true,
        scanErrors,
        scope,
        routes,
        ...(provenance ? {provenance} : {}),
        ...(resolutionErrors.length ? {resolutionErrors} : {}),
      });
      details = `${options.output} and ${options['shard-output']}`;
    }
    const broken = [
      scanErrors.length ? `${scanErrors.length} story scan(s) failed` : '',
      resolutionErrors.length ? `${resolutionErrors.length} component(s) failed route resolution` : '',
    ].filter(Boolean).join(' and ');
    throw new Error(`Accessibility coverage is incomplete. ${broken}. Details written to ${details}.`);
  }
  if (shard) {
    if (provenance?.scanMode === 'dev-server') {
      // In the dev-server mode the live tree IS the scanned artifact, so a
      // change invalidates the shard outright.
      const digestAfter = await workspaceDigest(workspace);
      if (digestAfter !== provenance.treeDigestAtScanStart) {
        throw new Error('Storybook sources changed during the accessibility scan.');
      }
    } else if (provenance?.scanMode === 'static' && provenance.treeDigestAtBuild) {
      // A static scan reads only the immutable build (itself digest-gated),
      // so a later tree edit does not corrupt the result — but the artifact
      // no longer reflects the checkout, which the provenance record must say.
      const digestAfter = await workspaceDigest(workspace);
      if (digestAfter !== provenance.treeDigestAtBuild) {
        console.warn('NOTE: the source tree changed after the audited snapshot was built; the shard describes the built snapshot, not the current checkout.');
        provenance.treeDigestAtScanEnd = digestAfter;
        provenance.treeChangedAfterBuild = true;
      }
    }
    const data = shardPayload(routes, results, provenance);
    await saveJson(options['shard-output'], {
      ...data, scope, routes,
      ...(provenance ? {provenance} : {}),
      ...(resolutionErrors.length ? {resolutionErrors} : {}),
    });
    console.log(`Shard results written to ${options['shard-output']}`);
    if (resolutionErrors.length) {
      throw new Error(`Accessibility coverage is incomplete. ${resolutionErrors.length} component(s) failed route resolution: ${resolutionErrors.map(({component}) => component).join(', ')}.`);
    }
    return;
  }
  let completion;
  if (options['require-full']) {
    const expected = Object.keys(await pinnedStoryIdentities(workspace));
    const planned = new Set(expected);
    const completed = new Set(routes.map(route => route.storyId));
    const missing = expected.filter(id => !completed.has(id));
    const extra = [...completed].filter(id => !planned.has(id));
    if (!expected.length || missing.length || extra.length || completed.size !== routes.length ||
      results.length !== routes.length || routes.some((_, index) => !Array.isArray(results[index]))) {
      throw new Error(`Incomplete fixed-version accessibility results. Missing (${missing.length}): ${missing.join(', ')}. Unexpected (${extra.length}): ${extra.join(', ')}.`);
    }
    completion = {plannedStories: planned.size, completedStories: completed.size};
  }
  const report = reportFor(routes, results, scope);
  if (completion) report.completion = completion;
  if (provenance) {
    // Same contract as the shard path: a static scan is not invalidated by
    // post-build tree edits, but the report must disclose the drift.
    if (provenance.scanMode === 'static' && provenance.treeDigestAtBuild) {
      const digestNow = await workspaceDigest(workspace);
      if (digestNow !== provenance.treeDigestAtBuild) {
        provenance.treeDigestAtScanEnd = digestNow;
        provenance.treeChangedAfterBuild = true;
        console.warn('NOTE: the source tree changed after the audited snapshot was built; the report describes the built snapshot, not the current checkout.');
      }
    }
    report.provenance = provenance;
  }
  await saveJson(options.output, report);
  console.log(`Audited ${routes.length} stories. Report written to ${options.output}`);
  if (routes.length) await applyBaseline(report);
}

try {
  await run();
} catch (error) {
  // A fatal build/server/browser failure otherwise leaves CI with no shard
  // artifact at all. This file is not mergeable (`incomplete` is rejected
  // before any result is read); it exists so the always-on artifact upload
  // carries the reason the lane never produced measurements.
  if (shard && options['shard-output'] && !existsSync(resolve(options['shard-output']))) {
    await saveJson(options['shard-output'], {
      version: SHARD_FILE_VERSION,
      shard,
      incomplete: true,
      fatal: String(error?.message ?? error).split('\n')[0].slice(0, 500),
    }).catch(() => {});
  }
  throw error;
}
