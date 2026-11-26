// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue Storybook adapter for the Astryx 0.7.17 accessibility audit.
import {AxeBuilder} from '@axe-core/playwright';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {chromium} from 'playwright';
import {createServer, preview} from 'vite';
import baselineTools from './a11y-baseline.cjs';
import offlineMedia from './a11y-offline-media.cjs';
import shardTools from './a11y-shards.cjs';
import {mergeStoryShards, pinnedStoryIdentities, readChangedStoryFiles, selectChangedStoryRoutes, workspaceDigest} from './a11y-story-workspace.mjs';

const {buildBaseline, diffAgainstBaseline, formatDiffSummary, formatResolvedWarning, storyKey} = baselineTools;
const {isRemoteImage, routeRemoteImages, STAND_IN_IMAGE} = offlineMedia;
const {parseShard, shardFile, shardItems} = shardTools;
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
    await page.goto(origin, {waitUntil: 'domcontentloaded'});
    return await page.evaluate(async ({components, stories, identities}) => {
      // Import the same catalog and lazy Vue modules used by the actual preview.
      const modulePath = '/src/website/pages/storybook/storyCatalog.ts';
      const catalog = await import(modulePath);
      const wantedComponents = new Set(components);
      const seenComponents = new Set();
      const wantedStories = new Set(stories);
      const seenStories = new Set();
      const routes = new Map();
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
        const {fixtures} = await catalog.loadStoryGroup(component);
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
      if (unresolvedComponents.length) throw new Error('Unknown components: ' + unresolvedComponents.join(', '));
      if (unresolvedStories.length) throw new Error('Unknown Vue stories in the selected component scope: ' + unresolvedStories.join(', '));
      if (!routes.size) throw new Error('The selected component scope has no Vue stories.');
      if (!components && !stories) {
        const expected = catalog.officialStoryGroups.flatMap(group => {
          const file = group.path.slice('apps/storybook/stories/'.length, -'.stories.tsx'.length);
          return group.stories.map(name => file + '/' + name);
        });
        const missing = expected.filter(id => !seenStories.has(id));
        if (missing.length) throw new Error('Fixed-version stories without a runnable Vue route: ' + missing.join(', '));
      }
      return [...routes.values()];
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

async function scanStory(page, origin, route, scanCrossOrigin = false) {
  const errors = [];
  const onPageError = error => errors.push(error.message);
  const onConsole = message => {
    if (message.type() === 'error' && /^Story .+ failed to (replay|render)\b/.test(message.text())) errors.push(message.text());
  };
  page.on('pageerror', onPageError);
  page.on('console', onConsole);
  try {
    await page.setViewportSize(route.viewport ?? defaultViewport);
    const target = options['storybook-dir']
      ? `/storybook/iframe.html?${new URLSearchParams({id: route.publishedId, viewMode: 'story', viewportFrame: '1'})}`
      : `#${route.path}`;
    await page.goto(new URL(target, origin).href, {waitUntil: 'domcontentloaded', timeout: 15000});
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

async function scanRoutes(context, origin, routes) {
  const results = new Array(routes.length);
  const scanErrors = [];
  let next = 0;
  async function worker() {
    let page = await openAuditPage(context, origin);
    try {
      while (next < routes.length) {
        const index = next++;
        const route = routes[index];
        try {
          // Reload the document for every story while retaining the browser tab.
          // Hash routes in the Vite development server also need a fresh document.
          if (!options['storybook-dir'] && page.url() !== 'about:blank') await page.goto('about:blank');
          results[index] = await scanStory(page, origin, route).catch(async error => {
            if (error.cause?.name !== 'TimeoutError') throw error;
            console.warn(`Retrying accessibility readiness for ${route.storyId} after a browser timeout.`);
            await page.close();
            page = await openAuditPage(context, origin);
            return scanStory(page, origin, route);
          });
          if (results[index] === null) {
            // Chromium isolates cross-origin frames in separate targets.
            // Routes for those stories use the browser-wide image interceptor.
            const fallback = await context.browser().newContext({viewport: defaultViewport, reducedMotion: 'reduce'});
            try {
              await routeRemoteImages(fallback, origin);
              await initAuditDocument(fallback);
              results[index] = await scanStory(await fallback.newPage(), origin, route, true);
            } finally {
              await fallback.close();
            }
          }
        } catch (error) {
          const failure = {storyId: route.storyId, message: error.message};
          scanErrors.push(failure);
          console.error(failure.message);
          if (page.isClosed()) page = await openAuditPage(context, origin);
        }
      }
    } finally {
      await page.close();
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
  const server = await createServer({
    root: playground,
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
    if (options['storybook-dir']) {
      published = await preview({
        root: playground,
        configFile: resolve(playground, 'vite.config.ts'),
        build: {outDir: resolve(options['storybook-dir'])},
        preview: {
          host: '127.0.0.1', port: 0, strictPort: true,
          headers: {'Cache-Control': 'public, max-age=3600'},
        },
      });
    }
    const canvasOrigin = published ? published.resolvedUrls?.local[0] : origin;
    if (!canvasOrigin) throw new Error('The published Storybook server has no local URL.');
    browser = await chromium.launch();
    const context = await browser.newContext({viewport: defaultViewport, reducedMotion: 'reduce'});
    await initAuditDocument(context);
    const manifest = await loadStoryRoutes(context, origin, scope);
    const routes = scope.changedFiles ? selectChangedStoryRoutes(manifest, scope, server, workspace) : manifest;
    const selected = shard ? shardItems(routes, shard) : routes;
    if (shard) console.log(`Shard ${shard.index}/${shard.count}: ${selected.length} of ${routes.length} stories`);
    return {routes, ...await scanRoutes(context, canvasOrigin, selected)};
  } finally {
    try {
      await browser?.close();
    } finally {
      await Promise.all([server.close(), published?.close()]);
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
  const storybookSha = shard || merge ? await workspaceDigest(workspace) : null;
  const {routes, results, scanErrors = []} = merge
    ? mergeStoryShards(merge, scope, storybookSha)
    : await scanWorkspace(scope);
  if (scanErrors.length) {
    const selected = shard ? shardItems(routes, shard) : routes;
    const completedRoutes = selected.filter((_, index) => Array.isArray(results[index]));
    const report = reportFor(completedRoutes, results.filter(Array.isArray), scope);
    await saveJson(options.output, {...report, scanErrors, plannedStories: selected.length});
    throw new Error(`Accessibility coverage is incomplete. ${scanErrors.length} story scan(s) failed. Details written to ${options.output}.`);
  }
  if (shard) {
    if (await workspaceDigest(workspace) !== storybookSha) {
      throw new Error('Storybook sources changed during the accessibility scan.');
    }
    const violationsByStory = shardItems(routes, shard).map(({storyId}, index) => [storyId, results[index]]);
    const data = shardFile({storyIds: routes.map(route => route.storyId), shard, storybookSha, violationsByStory});
    await saveJson(options['shard-output'], {...data, scope, routes});
    console.log(`Shard results written to ${options['shard-output']}`);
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
  await saveJson(options.output, report);
  console.log(`Audited ${routes.length} stories. Report written to ${options.output}`);
  if (routes.length) await applyBaseline(report);
}

await run();
