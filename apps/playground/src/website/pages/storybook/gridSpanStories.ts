// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, type VNode, type VNodeChild} from 'vue';
import {Grid, GridSpan, type GridProps, type GridSpanProps} from '@syntrofic/core/Grid';
import {Text} from '@syntrofic/core/Text';
import type {Fixture} from './storyCatalog';
import {story} from './tableSatelliteStoryHelpers';

const itemStyle = {
  boxSizing: 'border-box', padding: 'var(--spacing-3)',
  backgroundColor: 'var(--color-background-muted)', borderRadius: 'var(--radius-element)',
} as const;
const spanStyle = {...itemStyle, outline: '1px dashed var(--color-border-emphasized)', outlineOffset: '-1px'};
function item(bodies: string[], tall = false, marker?: string) {
  return bodies.map(body => h('div', {key: body, 'data-audit-item': marker, style: {
    ...itemStyle, ...(tall ? {minBlockSize: '96px'} : {}),
  }}, body));
}
function grid(id: string, parts: VNode[], options: GridProps = {}) {
  return h(Grid, {'data-audit-grid': id, columns: 3, gap: 2, ...options}, {default: () => parts});
}
function span(id: string, content: VNodeChild, options: GridSpanProps = {}) {
  return h(GridSpan, {'data-audit-case': id, ...options}, {default: () => h('div', {style: spanStyle}, [content])});
}
const body = ['One', 'Two', 'Three', 'Four'];
export default [
  story('SpanMatrix', () => () => h('div', {style: {
    display: 'flex', flexDirection: 'column', gap: 'var(--spacing-6)', boxSizing: 'border-box',
    inlineSize: '100%', maxInlineSize: '720px', minInlineSize: 0,
  }}, [
    grid('numeric', [span('numeric', 'Spans 2 columns', {columns: 2}), ...item(body.slice(0, 1))]),
    grid('full', [span('full', 'Spans every explicit column', {columns: 'full'}), ...item(body.slice(0, 3))]),
    grid('rows', [span('rows', 'Spans 2 rows', {rows: 2}), ...item(body)], {rowHeight: 48}),
    h('div', {'data-audit-host': 'long-content', style: {maxInlineSize: '240px', minInlineSize: 0}}, [
      grid('long-content', [span('long-content', h(Text, {'data-audit-text': 'long-content', type: 'body', maxLines: 1}, {
        default: () => 'A long single-line label that is much wider than its 240px grid and truncates inside the span',
      }), {columns: 'full'})], {columns: 2}),
    ]),
    grid('aligned', [
      ...item(['Tall item'], true), ...item(['Short plain item'], false, 'aligned-plain'),
      span('aligned', 'Short spanned item'),
    ], {align: 'center'}),
  ])),
] satisfies readonly Fixture[];
