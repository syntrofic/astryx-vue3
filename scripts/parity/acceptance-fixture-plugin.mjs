// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Shared Vite plugin for browser-level acceptance probes: serves a minimal
 * HTML shell plus a virtual module that mounts a single storybook fixture in
 * isolation through the real StoryCanvas renderer.
 */

import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const workspace = resolve(fileURLToPath(new URL('.', import.meta.url)), '../..');

export function acceptanceFixturePlugin() {
  const prefix = '\0syntrofic-acceptance:';
  const browserPrefix = '__x00__syntrofic-acceptance:';
  const encode = payload => Buffer.from(JSON.stringify(payload)).toString('base64url');
  const decode = token => JSON.parse(Buffer.from(token, 'base64url').toString('utf8'));
  return {
    name: 'syntrofic-browser-acceptance-fixtures',
    acceptanceUrl(payload) {
      return `/__acceptance/${encode(payload)}`;
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const pathname = request.url?.split('?', 1)[0] ?? '';
        if (!pathname.startsWith('/__acceptance/')) return next();
        const token = pathname.slice('/__acceptance/'.length);
        response.statusCode = 200;
        response.setHeader('content-type', 'text/html; charset=utf-8');
        response.end(`<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><style>@layer reset, astryx-base, astryx-theme;</style><title>Syntrofic browser acceptance</title></head><body><div id="app"></div><script type="module" src="/@id/${browserPrefix}${token}"></script></body></html>`);
      });
    },
    resolveId(id) {
      return id.startsWith(prefix) ? id : undefined;
    },
    load(id) {
      if (!id.startsWith(prefix)) return undefined;
      const payload = decode(id.slice(prefix.length));
      const componentPath = `${workspace}/packages/core/src/components/${payload.component}/${payload.component}.vue`;
      return `import {createApp, h, reactive} from 'vue';
import '/src/globals.css';
import StoryCanvas from '/src/website/pages/storybook/StoryCanvas.vue';
import fixturesModule from '/src/website/pages/storybook/${payload.module}';
${payload.packageName === 'core' ? `import componentModule from ${JSON.stringify(`/@fs/${componentPath}`)};` : 'const componentModule = undefined;'}
const payload = ${JSON.stringify(payload)};
const fixtures = fixturesModule.default ?? fixturesModule;
const normalize = text => text.toLowerCase().replace(/[^a-z0-9]/g, '');
const fixture = fixtures.find(item => normalize(item.routeName ?? item.name) === normalize(payload.fixture));
if (!fixture) throw new Error('Fixture ' + payload.fixture + ' not found in ${payload.module}; available: ' + fixtures.map(item => item.routeName ?? item.name).join(', '));
if (payload.query?.dir) document.documentElement.dir = payload.query.dir;
if (payload.query?.mode) document.documentElement.dataset.mode = payload.query.mode;
const overrides = reactive({});
function recordAction(_label, value, field) {
  if (field && !(value instanceof Event)) overrides[field] = value;
}
createApp({
  render: () => h('main', {
    id: 'storybook-root',
    'data-storybook-fixture': payload.fixture,
    dir: payload.query?.dir,
    style: {padding: '24px', minHeight: '100vh', boxSizing: 'border-box', background: 'var(--color-background-body)', color: 'var(--color-text-primary)'},
  }, [h(StoryCanvas, {component: componentModule, fixture, overrides, onAction: recordAction})]),
}).mount('#app');
`;
    },
  };
}

export function storyModuleName(component) {
  return `${component.slice(0, 1).toLowerCase()}${component.slice(1)}Stories.ts`;
}
