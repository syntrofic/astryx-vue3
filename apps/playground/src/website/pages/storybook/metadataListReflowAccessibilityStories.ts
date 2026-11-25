// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h} from 'vue';
import {MetadataList, MetadataListItem} from '@syntrofic/core/MetadataList';
import {HStack, StackItem} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import type {Fixture} from './storyCatalog';

const token = 'https://example.com/orders/2026/aVeryLongUnbrokenOrderIdentifierWiderThanAPhone';

function fixture(name: string, props: Record<string, unknown> = {}, status = false): Fixture {
  const amount = name === 'AmountInRow';
  const longLabel = name === 'LongLabelTwoColumns';
  return {
    name,
    layout: 'fullscreen',
    viewport: {width: 320, height: 640},
    view: defineComponent({
      setup: () => () => h('div', {
        style: {padding: '8px'},
        'data-testid': amount ? undefined : 'frame',
      }, [
        h(MetadataList, props, () => [
          amount ? h(MetadataListItem, {label: 'Shipping'}, () => h(HStack, null, () => [
            h(StackItem, {size: 'fill'}, () =>
              h(Text, {type: 'body'}, () => 'Free shipping by ground, three to five days')),
            h(Text, {type: 'body', 'data-testid': 'amount'}, () => '$1,234.56'),
          ])) : longLabel
            ? h(MetadataListItem, {label: 'Internationalizationconfigurationidentifier'}, () => 'Enabled')
            : h(MetadataListItem, {label: 'Link'}, () =>
                h(Text, {type: 'body', 'data-testid': 'token'}, () => token)),
          status && h(MetadataListItem, {label: 'Status'}, () => 'Shipped'),
        ]),
      ]),
    }),
  };
}

const fixtures: readonly Fixture[] = [
  fixture('AmountInRow'),
  fixture('TokenSideBySide'),
  fixture('TokenStacked', {label: {position: 'top'}}),
  fixture('TokenHorizontal', {orientation: 'horizontal'}, true),
  fixture('TokenTwoColumns', {columns: 2}, true),
  fixture('LongLabelTwoColumns', {columns: 2}, true),
];

export default fixtures;
