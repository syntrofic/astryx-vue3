// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h} from 'vue';
import {Collapsible, CollapsibleGroup} from '@syntrofic/core/Collapsible';
import type {Fixture} from './storyCatalog';

const items = [
  {value: 'profile', label: 'Profile settings'},
  {value: 'privacy', label: 'Privacy settings'},
  {value: 'notifications', label: 'Notification settings'},
] as const;
type ItemValue = (typeof items)[number]['value'];

function accordion(name: string, defaultValue: ItemValue | ItemValue[], disabled?: ItemValue): Fixture {
  return {
    name,
    layout: 'padded',
    view: defineComponent({
      setup: () => () => h('div', [
        h(CollapsibleGroup, {type: Array.isArray(defaultValue) ? 'multiple' : 'single', defaultValue},
          () => items.map(({value, label}) => h(Collapsible, {
            key: value, value, trigger: label, isDisabled: disabled === value,
          }, () => `${label} content`))),
        h('button', {type: 'button'}, 'After the group'),
      ]),
    }),
  };
}

const fixtures: readonly Fixture[] = [
  accordion('SingleCollapsedMiddle', 'profile'),
  accordion('SingleExpandedFirst', 'profile'),
  accordion('MultipleCollapsedLast', ['profile', 'privacy']),
  accordion('SingleDisabledCollapsed', 'profile', 'privacy'),
  accordion('SingleDisabledExpanded', 'profile', 'profile'),
];

export default fixtures;
