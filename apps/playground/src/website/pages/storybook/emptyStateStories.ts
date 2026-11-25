// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, type VNode} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {EmptyState, type EmptyStateProps} from '@syntrofic/core/EmptyState';
import type {Fixture} from './storyCatalog';

const emoji = (symbol: string, size = 48) => () => h('span', {style: {fontSize: `${size}px`}}, symbol);
const actions = (secondary: string, primary: string) => () => [
  h(Button, {label: secondary, variant: 'secondary'}),
  h(Button, {label: primary, variant: 'primary'}),
];

function example(
  name: string,
  props: EmptyStateProps,
  slots?: Record<string, () => VNode | VNode[] | false | string>,
): Fixture {
  const defaults = {description: undefined, isCompact: false, ...props};
  return {
    name, props: defaults,
    fullscreenArgs: ['title', 'description', 'isCompact'],
    view: slots ? defineComponent({
      inheritAttrs: false,
      emits: ['action'],
      setup: (_, {attrs}) => () => h(EmptyState, {...defaults, ...attrs}, slots),
    }) : undefined,
  };
}

const stories: readonly Fixture[] = [
  example('Default', {title: 'No results found', description: 'Try adjusting your search or filters to find what you need.'}),
  example('TitleOnly', {title: 'Nothing here yet'}),
  example('NonRenderingOptionalSlots', {title: 'Nothing here yet', description: ''}, {
    icon: () => false, actions: () => '',
  }),
  example('WithIcon', {title: 'No messages', description: "You're all caught up!"}, {icon: emoji('📭')}),
  example('WithActions', {title: 'No results found', description: 'Try adjusting your search or filters.'}, {
    icon: emoji('🔍'), actions: actions('Go back', 'Clear filters'),
  }),
  example('Compact', {title: 'No items', description: 'Nothing to show here.', isCompact: true}, {icon: emoji('📋', 32)}),
  example('CompactWithActions', {title: 'No data', description: 'Add some data to get started.', isCompact: true}, {
    actions: actions('Import', 'Add item'),
  }),
  {
    name: 'FullExample',
    view: defineComponent({
      setup: () => () => h('div', {style: {border: '1px dashed #ccc', borderRadius: '12px', maxWidth: '480px'}}, [
        h(EmptyState, {
          title: 'No notifications',
          description: 'When you receive notifications, they will appear here. Check back later!',
        }, {icon: emoji('📬'), actions: actions('Settings', 'Refresh')}),
      ]),
    }),
  },
];

export default stories;
