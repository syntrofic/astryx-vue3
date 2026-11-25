// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, type VNode} from 'vue';
import {Banner} from '@syntrofic/core/Banner';
import {CommandPaletteEmpty} from '@syntrofic/core/CommandPalette';
import {Heading} from '@syntrofic/core/Heading';
import {Text} from '@syntrofic/core/Text';
import type {Fixture} from './storyCatalog';

const token = 'https://example.com/releases/2026/aVeryLongUnbrokenTokenThatIsMuchWiderThanAPhone';

function padded(...children: VNode[]) {
  return h('div', {style: {padding: '8px'}}, children);
}

const stories: readonly Fixture[] = [
  {name: 'Untruncated', layout: 'fullscreen', view: () => padded(
    h(Heading, {level: 1, 'data-testid': 'heading'}, {default: () => token}),
    h(Text, {'data-testid': 'text-inline'}, {default: () => token}),
    h(Text, {display: 'block', 'data-testid': 'text-block'}, {default: () => token}),
  )},
  {name: 'Truncated', layout: 'fullscreen', view: () => padded(
    h(Heading, {level: 1, maxLines: 1, 'data-testid': 'heading'}, {default: () => token}),
    h(Text, {maxLines: 1, 'data-testid': 'text'}, {default: () => token}),
  )},
  {name: 'CommandPaletteEmptyText', layout: 'fullscreen', view: () => h(CommandPaletteEmpty, null, {
    default: () => h(Text, {'data-testid': 'text'}, {default: () => `No results for ${token}`}),
  })},
  {name: 'BannerText', layout: 'fullscreen', view: () => padded(
    h(Banner, {status: 'info', title: 'Release notes'}, {
      description: () => h(Text, {'data-testid': 'text'}, {default: () => token}),
    }),
  )},
];

export default stories;
