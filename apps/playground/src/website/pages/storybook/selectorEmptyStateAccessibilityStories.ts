// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h} from 'vue';
import {Selector} from '@syntrofic/core/Selector';
import type {Fixture} from './storyCatalog';

const fixtures: readonly Fixture[] = [{
  name: 'ElementEmptySearchText',
  title: 'element emptySearchText',
  view: defineComponent({
    setup: () => () => h('div', {'data-empty-scenario': 'element'}, [
      h(Selector, {
        label: 'Fruit',
        options: [{value: 'apple', label: 'Apple'}, {value: 'banana', label: 'Banana'}],
        value: 'apple',
        onChange: () => {},
        hasSearch: true,
        emptySearchText: h('span', [
          'Nothing like that here. ',
          h('a', {href: '#new'}, 'Add a fruit'),
          h('span', {'aria-hidden': 'true'}, ' →'),
        ]),
      }),
    ]),
  }),
}];

export default fixtures;
