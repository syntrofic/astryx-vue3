// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, type VNodeChild} from 'vue';
import {CommandPalette, type CommandPaletteProps, type SearchableItem, type SearchSource} from '@syntrofic/core';
import {defineTheme} from '@syntrofic/core/theme';
import type {Fixture} from './storyCatalog';

export const noop = () => {};
export const groupHeadingTheme = (name: string) => defineTheme({name, components: {
  'command-palette-group-heading': {base: {fontWeight: 'var(--font-weight-bold)', color: 'var(--color-accent)', textTransform: 'uppercase'}},
}});
export function paletteStory(name: string, render: () => VNodeChild, layout?: Fixture['layout']): Fixture {
  return {name, layout, view: defineComponent({name: `Palette${name}`, setup: () => render})};
}
export function inlinePalette(source: SearchSource, props: Partial<CommandPaletteProps> = {}) {
  return h(CommandPalette, {isOpen: true, isInline: true, onOpenChange: noop, searchSource: source, ...props});
}
export function matrixPanel(label: string, children: VNodeChild) {
  return h('section', {style: {flex: '1 1 280px', minWidth: 0}}, [
    h('h2', {style: {marginBlock: '0 8px', font: 'inherit', fontWeight: 600}}, label),
    children,
  ]);
}
export const matrixStyle = {
  display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: '16px',
  width: '100%', padding: '16px', boxSizing: 'border-box',
};
export function delayedSource(items: readonly SearchableItem[], delay: number): SearchSource {
  let cancelPending: (() => void) | undefined;
  return {
    bootstrap: () => [],
    cancel() { cancelPending?.(); },
    search(query) {
      cancelPending?.();
      return new Promise(resolve => {
        const finish = (rows: SearchableItem[]) => {
          clearTimeout(timer);
          cancelPending = undefined;
          resolve(rows);
        };
        const timer = setTimeout(() => finish(items.filter(item => item.label.toLowerCase().includes(query.toLowerCase()))), delay);
        cancelPending = () => finish([]);
      });
    },
  };
}
