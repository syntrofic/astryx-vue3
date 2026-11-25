// Copyright (c) Meta Platforms, Inc. and affiliates.

import {createApp, h, onBeforeUnmount, onMounted, ref, shallowRef, type VNode} from 'vue';
import {ContextMenu} from '@syntrofic/core/ContextMenu';
import {Selector} from '@syntrofic/core/Selector';
import {menuAction} from './menuStorySupport';
import {overlayStory} from './overlayStoryHelpers';
import type {Fixture} from './storyCatalog';

function shadowStory(
  name: string, outputId: string, render: (value: string, select: (value: string) => void) => VNode, padding?: string,
): Fixture {
  return overlayStory(name, action => {
    const host = shallowRef<HTMLElement | null>(null);
    const value = ref('');
    function select(next: string) { value.value = next; action('Selection', next); }
    let dispose: (() => void) | undefined;
    onMounted(() => {
      const element = host.value;
      if (!element) return;
      const shadow = element.shadowRoot ?? element.attachShadow({mode: 'open'});
      const mount = element.ownerDocument.createElement('div');
      shadow.append(mount);
      const app = createApp({render: () => render(value.value, select)});
      app.config.idPrefix = 'storybook-shadow-menu';
      app.mount(mount);
      dispose = () => { app.unmount(); mount.remove(); };
    });
    onBeforeUnmount(() => dispose?.());
    return () => [
      h('div', {ref: host, 'data-testid': 'shadow-host', style: padding ? {padding} : undefined}),
      h('output', {'data-testid': outputId}, value.value),
    ];
  });
}

const stories: readonly Fixture[] = [
  shadowStory('SelectorInShadowRoot', 'selected-value', (value, select) => h(Selector, {
    label: 'Fruit', options: ['Apple', 'Banana', 'Orange'], value,
    onChange: (next: string | null) => select(next ?? ''),
  })),
  shadowStory('ContextMenuInShadowRoot', 'picked-item', (_value, select) => h(ContextMenu, {
    items: [menuAction(select, 'Cut'), menuAction(select, 'Copy')],
  }, {default: () => h('div', {style: {padding: '24px', border: '1px dashed'}}, 'Right-click inside the shadow root')}), '48px'),
];

export default stories;
