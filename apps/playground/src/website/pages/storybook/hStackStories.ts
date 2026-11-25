// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, type CSSProperties} from 'vue';
import {HStack, type HStackProps} from '@syntrofic/core/HStack';
import {Text} from '@syntrofic/core/Text';
import type {Fixture} from './storyCatalog';

const box = {width: 240, height: 64};
const boxStyle: CSSProperties = {
  boxSizing: 'border-box', outline: '1px dashed var(--color-border-emphasized)',
  outlineOffset: -1, borderRadius: 'var(--radius-element)',
};
const itemStyle: CSSProperties = {
  boxSizing: 'border-box', inlineSize: '24px', blockSize: '24px', flexShrink: 0,
  backgroundColor: 'var(--color-accent)', borderRadius: 'var(--radius-inner)',
};
const rows: readonly [label: string, auditCase: string, props: HStackProps, count?: number][] = [
  ['Default', 'default', {...box, gap: 2}],
  ['hAlign end', 'h-end', {...box, gap: 2, hAlign: 'end'}],
  ['justify between', 'justify-between', {...box, justify: 'between'}],
  ['hAlign center over justify end', 'h-wins', {...box, gap: 2, hAlign: 'center', justify: 'end'}],
  ['vAlign center', 'v-center', {...box, gap: 2, vAlign: 'center'}],
  ['align end', 'align-end', {...box, gap: 2, align: 'end'}],
  ['vAlign start over align end', 'v-wins', {...box, gap: 2, vAlign: 'start', align: 'end'}],
  ['wrap', 'wrap', {gap: 2, wrap: 'wrap', width: 120}, 6],
];

const stories: readonly Fixture[] = [{
  name: 'AlignmentMatrix',
  view: () => h('div', {style: {
    display: 'flex', flexDirection: 'column', gap: 'var(--spacing-4)', boxSizing: 'border-box',
    padding: 'var(--spacing-4)',
  }}, rows.map(([label, auditCase, props, count = 3]) => h('div', {style: {
    display: 'flex', flexDirection: 'column', gap: 'var(--spacing-1)',
  }}, [
    h(Text, {type: 'supporting'}, {default: () => label}),
    h(HStack, {...props, 'data-audit-case': auditCase, xstyle: boxStyle}, {
      default: () => Array.from({length: count}, (_, index) =>
        h('div', {key: index, 'data-audit-item': index, style: itemStyle})),
    }),
  ]))),
}];

export default stories;
