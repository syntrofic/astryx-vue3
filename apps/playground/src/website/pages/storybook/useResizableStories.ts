// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, shallowRef, type VNodeChild} from 'vue';
import {Layout, LayoutPanel, ResizeHandle, useResizable, type ResizableRegion} from '@syntrofic/core';
import {content, panel, resizableStory, split} from './resizableStorySupport';
import StructuredPercentSizing from './useResizableStructuredPercentStory.vue';
import type {Fixture} from './storyCatalog';

const centered = {display: 'flex', alignItems: 'center', justifyContent: 'center'};
const card = {
  backgroundColor: 'var(--color-background-card)', border: '1px solid var(--color-border)',
  borderRadius: 'var(--radius-container)', margin: 'var(--spacing-2)',
};
function handle(region: ResizableRegion, direction: 'horizontal' | 'vertical' = 'horizontal',
  hasDivider = true, isReversed = false) {
  return h(ResizeHandle, {direction, hasDivider, isReversed, resizable: region.props});
}

function leading(region: ResizableRegion, body: VNodeChild, hasDivider = true, muted = false) {
  return [
    panel({width: region.size, hasDivider: false,
      style: muted ? {backgroundColor: 'var(--color-background-muted)'} : undefined}, () => body),
    handle(region, 'horizontal', hasDivider),
  ];
}
const main = () => content(() => 'Content');

const Horizontal = resizableStory('Horizontal', () => {
  const sidebar = useResizable({defaultSize: 200, minSize: 100, maxSize: 500});
  return () => split({start: () => leading(sidebar, 'Sidebar'), content: main}, 300);
});

const Vertical = resizableStory('Vertical', () => {
  const top = useResizable({defaultSize: 150, minSize: 60, maxSize: 250, direction: 'vertical'});
  return () => split({
    header: () => [
      h(LayoutPanel, {width: '100%', padding: 4}, {default: () => h('div', {style: {height: `${top.size}px`}}, 'Header')}),
      handle(top, 'vertical'),
    ],
    content: main,
  }, 300);
});

const ThreePanel = resizableStory('ThreePanel', () => {
  const left = useResizable({defaultSize: 180, minSize: 120, maxSize: 300});
  const right = useResizable({defaultSize: 220, minSize: 150, maxSize: 400});
  return () => split({
    start: () => leading(left, 'Folders'),
    content: () => content(() => 'Inbox'),
    end: () => [
      handle(right, 'horizontal', true, true),
      panel({width: right.size, hasDivider: false}, () => 'Preview'),
    ],
  }, 300);
});

function editorStory(name: string, mixed: boolean) {
  return resizableStory(name, () => {
    const sidebar = useResizable({defaultSize: 200, minSize: 120, maxSize: 350});
    const editor = useResizable({defaultSize: 200, minSize: 80, maxSize: 250, direction: 'vertical'});
    return () => split({
      start: () => leading(sidebar, 'Explorer', !mixed, mixed),
      content: () => content(() => h('div', {
        style: {display: 'flex', flexDirection: 'column', height: '100%'},
      }, [
        h('div', {style: {...centered, flexShrink: 0, height: `${editor.size}px`}}, 'Editor'),
        handle(editor, 'vertical', !mixed),
        h('div', {style: {...centered, ...(mixed ? card : {}), flex: 1}}, 'Terminal'),
      ]), {padding: 0}),
    }, 300);
  });
}

const AlwaysVisible = resizableStory('AlwaysVisible', () => {
  const sidebar = useResizable({defaultSize: 250, minSize: 100, maxSize: 500});
  return () => split({start: () => leading(sidebar, 'Sidebar'), content: main}, 300);
});

function percentStory(name: string, viewport: boolean) {
  return resizableStory(name, () => {
    const frame = shallowRef<HTMLElement | null>(null);
    const region = useResizable(viewport
      ? {defaultSize: '25%', minSize: 80}
      : {defaultSize: '40%', minSize: '15%', maxSize: '60%', containerRef: frame});
    return () => h('div', {
      ref: frame, 'data-testid': viewport ? 'viewport-pct' : undefined,
      style: {height: '300px', width: '100%', border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-container)', overflow: 'hidden'},
    }, [h(Layout, {height: 'fill'}, {
      start: () => leading(region, h('div', {style: card}, `${Math.round(region.size)}px`)),
      content: main,
    })]);
  });
}

export default [
  Horizontal, Vertical, ThreePanel, editorStory('Nested', false), AlwaysVisible,
  editorStory('MixedContainers', true), percentStory('PercentageSizing', false),
  {name: 'StructuredPercentSizing', layout: 'padded', view: StructuredPercentSizing},
  percentStory('ViewportPercentage', true),
] satisfies readonly Fixture[];
