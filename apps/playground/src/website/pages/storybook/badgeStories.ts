// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, type CSSProperties, type VNode} from 'vue';
import {Badge, type BadgeVariant} from '@syntrofic/core/Badge';
import {Grid} from '@syntrofic/core/Grid';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import type {Fixture} from './storyCatalog';

const semanticVariants = ['neutral', 'info', 'success', 'warning', 'error'] as const;
const categoricalVariants = ['blue', 'cyan', 'green', 'orange', 'pink', 'purple', 'red', 'teal', 'yellow'] as const;
const row: CSSProperties = {display: 'flex', gap: '8px', alignItems: 'center'};
const column: CSSProperties = {display: 'flex', flexDirection: 'column'};
const dashedOutline = '1px dashed var(--color-border)';

function badge(label: string | number, variant?: BadgeVariant, warningIcon = false) {
  return h(Badge, {label, variant}, warningIcon ? {
    icon: () => h('span', {'aria-hidden': 'true'}, '⚠'),
  } : undefined);
}

function story(name: string, render: () => VNode, title?: string): Fixture {
  return {name, title, view: defineComponent({name: `Badge${name}Story`, setup: () => render})};
}

function labeledColumn(caption: string, width: number, child: VNode) {
  return h('div', [
    h('div', {style: {font: '600 12px system-ui', marginBottom: '6px'}}, caption),
    h('div', {style: {width: `${width}px`, outline: dashedOutline, padding: '4px'}}, [child]),
  ]);
}

const stories: readonly Fixture[] = [
  {name: 'Default', props: {label: 'Badge', variant: 'neutral'},
    argOptions: {variant: [...semanticVariants, ...categoricalVariants]}, fullscreenArgs: ['label']},
  story('MixedDirection', () => h('div', {style: row}, [
    'https://', '.com', '+3', '@alice', 'iPhone جديد', 'example.com موقع',
  ].map(text => h(Badge, {key: text, label: text})))),
  story('Variants', () => h('div', {style: row}, semanticVariants.map(
    variant => badge(variant.charAt(0).toUpperCase() + variant.slice(1), variant),
  ))),
  story('Counts', () => h('div', {style: row}, [badge(3, 'info'), badge('99+', 'error'), badge(12, 'success')])),
  story('StatusLabels', () => h('div', {style: row}, [
    badge('Active', 'success'), badge('Pending', 'warning'), badge('Failed', 'error'), badge('Draft', 'neutral'),
  ])),
  story('NonSemanticColors', () => h('div', {style: {display: 'flex', gap: '8px', flexWrap: 'wrap'}}, [
    badge('Design', 'blue'), badge('DevOps', 'cyan'), badge('Backend', 'green'),
    badge('Urgent', 'orange'), badge('Marketing', 'pink'), badge('Engineering', 'purple'),
    badge('Critical', 'red'), badge('Research', 'teal'), badge('Review', 'yellow'),
  ])),
  story('LongLabels', () => h('div', {style: {...column, gap: '20px'}}, [
    labeledColumn('In a 100px column', 100, badge('Awaiting security review', 'pink')),
    labeledColumn('With an icon — the icon holds its place, the label gives way', 140,
      badge('Awaiting security review', 'warning', true)),
    labeledColumn('Room to spare — unchanged', 300, badge('Active', 'success')),
  ]), 'Long labels in tight space'),
  story('LargerText', () => h('div', {style: {...column, gap: '16px'}}, [
    ...['default', '1.25rem', '2.5rem'].map(size => h('div', {
      key: size,
      'data-testid': `badge-row-${size}`,
      style: {...row, flexWrap: 'wrap', '--text-supporting-size': size === 'default' ? undefined : size},
    }, [badge(3, 'info'), badge('Ready'), badge('Shipped', 'success'), badge('Review', 'warning', true), badge('', 'success')])),
    h('div', {
      'data-testid': 'badge-row-crowded',
      style: {...row, width: '260px', '--text-supporting-size': '2.5rem'},
    }, [
      h('span', {style: {
        flex: 'none', width: '200px', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis',
      }}, 'Messages waiting in the shared inbox'),
      badge(3, 'info'),
    ]),
    h('div', {
      'data-testid': 'badge-row-narrow',
      style: {display: 'flex', gap: '8px', '--text-supporting-size': '2.5rem'},
    }, [
      h('div', {'data-testid': 'narrow-cell', style: {width: '52px', outline: dashedOutline}}, [badge(3, 'info')]),
    ]),
  ]), 'Larger text'),
  story('InLayouts', () => h('div', {style: {...column, gap: '24px', width: '320px'}}, [
    h(Grid, {'data-testid': 'badge-in-grid', columns: 2, gap: 2}, {
      default: () => [badge('Shipped', 'success'), badge('Ready')],
    }),
    h(VStack, {'data-testid': 'badge-in-vstack', gap: 2}, {
      default: () => [badge('Review', 'warning'), h(Text, {type: 'body'}, {
        default: () => 'The release waits for one more review.',
      })],
    }),
    h('div', {style: {width: '220px'}}, [
      h(HStack, {'data-testid': 'badge-in-hstack', gap: 2, vAlign: 'center'}, {
        default: () => [
          h('span', {style: {flex: 'none', width: '160px'}}, 'Messages waiting'),
          badge('Waiting for review', 'info'),
        ],
      }),
    ]),
  ]), 'In layouts'),
];

export default stories;
