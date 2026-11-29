// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Focused coverage for the fixed editor's Chat census catalog samples.
 * The visual sheet keeps the fixed nine sections; Chat's upstream census
 * entries travel separately and must render into the Vue part census.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

import {catalogRenderJobs, loadSheetCatalog} from '../theme-editor-contrast-catalog.mjs';
import {renderVueThemeCensus} from '../theme-editor-census-render.mjs';

const repo = fileURLToPath(new URL('../..', import.meta.url));
const reference = join(repo, '.reference');
const cli = join(reference, 'node_modules/@astryxdesign/cli');
const source = name => import(pathToFileURL(join(cli, 'api/theme-edit', name)).href);

async function upstreamChatItems() {
  const [{openProject}, {catalogItems}] = await Promise.all([
    source('_project.mjs'), source('_parts.mjs'),
  ]);
  const project = await openProject(reference);
  return catalogItems(project).items.filter(item => item.name.startsWith('Chat'));
}

test('the generated sheet carries the fixed upstream census catalog outside the nine sheet sections', async () => {
  const sheet = loadSheetCatalog();
  assert.deepEqual(sheet.groups.map(group => group.id), [
    'actions', 'inputs', 'selection', 'navigation', 'feedback', 'data', 'containers', 'overlays', 'pages',
  ], 'the visible sheet keeps the fixed nine-section contract');

  const expected = await upstreamChatItems();
  assert.equal(expected.length, 8, 'fixed Astryx 0.7.17 contributes eight Chat census samples');
  // The census supplement is the whole upstream `catalogItems` list: the fixed
  // census extraction renders exactly that catalog (cap-24 variants, mobile
  // layouts, and the sheet-less families), never the cap-12 visual showcase.
  assert.deepEqual(
    sheet.censusItems.filter(item => item.name.startsWith('Chat')),
    expected,
    'the generated census supplement carries the fixed Chat catalog byte-for-byte',
  );
  assert.ok(sheet.censusItems.length > 600, 'the supplement is the full upstream census catalog, not a hand-picked subset');

  const jobs = catalogRenderJobs(sheet).filter(job => job.group === 'census');
  assert.deepEqual(
    jobs.filter(job => job.name.startsWith('Chat')).map(job => ({name: job.name, label: job.label, tree: job.tree})),
    expected.map(item => ({name: item.name, label: item.label, tree: item.tree})),
    'the catalog adapter exposes every supplemental Chat sample to the census renderer',
  );
});

test('the Vue census extracts every upstream Chat oracle part', async () => {
  const {census, provenance} = await renderVueThemeCensus();
  assert.deepEqual(
    provenance.failures.filter(failure => failure.name.startsWith('Chat')),
    [],
    'no Chat catalog sample may fail to render',
  );

  for (const part of [
    'chat-composer-drawer',
    'chat-message',
    'chat-message-bubble',
    'chat-message-list',
    'chat-tool-calls',
  ]) {
    assert.ok(census.map[part], `${part} is extracted from the rendered Chat samples`);
  }

  assert.deepEqual(census.map['chat-composer-drawer'].attrs.collapsed, ['collapsed']);
  assert.deepEqual(census.map['chat-composer-drawer'].contains, ['badge', 'token']);
  assert.deepEqual(census.map['chat-message'].contains, ['avatar', 'avatar-fallback', 'chat-message-bubble']);
  assert.deepEqual(census.map['chat-message-bubble'].attrs.sender, ['assistant', 'user']);
  assert.deepEqual(census.map['chat-message-list'].contains, ['chat-message', 'chat-message-bubble']);
  assert.deepEqual(census.map['chat-tool-calls'].contains, ['icon']);

  const drawerPair = census.pairs.find(pair => pair.text === 'chat-composer-drawer');
  assert.equal(drawerPair?.sample, 'Attachments');
  assert.deepEqual(drawerPair?.fg.tokens, ['--color-text-primary']);
  assert.deepEqual(drawerPair?.bg.tokens, ['--color-background-surface']);
  const bubblePair = census.pairs.find(pair => pair.text === 'chat-message-bubble');
  assert.ok(bubblePair, 'bubble text is measured for contrast');
  assert.deepEqual(bubblePair.fg.tokens, ['--color-text-primary']);
  assert.deepEqual(bubblePair.bg.tokens, ['--color-neutral']);
  assert.deepEqual(bubblePair.within, ['chat-message', 'chat-message-list']);
});
