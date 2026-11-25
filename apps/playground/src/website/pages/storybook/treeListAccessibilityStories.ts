// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
import {TreeList} from '@syntrofic/core';
import {story} from './layerStoryHelpers';
import type {Fixture} from './storyCatalog';
import {waitForStoryElement} from './storyInteractions';

const rows = () => [
  {id: 'docs', label: 'Documents', description: 'Shared with the team',
    children: [{id: 'annual', label: 'Annual report'}]},
  {id: 'budget', label: 'Budget', description: 'Updated yesterday', startContent: h('span', '3'),
    endContent: h('button', {type: 'button'}, 'Pin')},
  {id: 'report', label: 'Report', description: 'Opens the report', href: '#report'},
  {id: 'export', label: 'Export', description: 'Downloads a file', onClick: () => {}},
];

const replayRowNames: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const doc = canvas.ownerDocument;
  const view = doc.defaultView;
  if (!view) throw new Error('Expected a TreeList canvas window');
  const row = (id: string) => waitForStoryElement(canvas, signal, () =>
    canvas.querySelector<HTMLElement>(`[role="treeitem"][data-tree-id="${id}"]`),
  );
  for (const item of rows()) {
    const treeItem = await row(item.id);
    const linkedText = (attribute: string) => (treeItem.getAttribute(attribute) ?? '')
      .split(/\s+/)
      .map(id => doc.getElementById(id)?.textContent?.trim() ?? '')
      .filter(Boolean)
      .join(' ');
    if (linkedText('aria-labelledby') !== item.label || linkedText('aria-describedby') !== item.description) {
      throw new Error(`Unexpected accessible label or description for ${item.label}`);
    }
  }
  const docs = await row('docs');
  const budget = await row('budget');
  docs.focus();
  docs.dispatchEvent(new view.KeyboardEvent('keydown', {key: 'b', bubbles: true, cancelable: true}));
  await waitForStoryElement(canvas, signal, () => doc.activeElement === budget ? budget : undefined);
};

export default [
  story('RowNames', () => () => h(TreeList, {'aria-label': 'Files', items: rows()}), {play: replayRowNames}),
];
