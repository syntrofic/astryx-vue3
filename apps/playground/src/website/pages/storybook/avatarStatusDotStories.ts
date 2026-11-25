// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
import type {Fixture} from './storyCatalog';
import {avatar, dot, row, story} from './avatarStoryHelpers';
import {CheckIcon, ClockIcon, XMarkIcon} from './avatarStoryIcons';

const statuses = [
  {variant: 'success', label: 'Online'},
  {variant: 'neutral', label: 'Away'},
  {variant: 'error', label: 'Do not disturb'},
] as const;
const custom = [
  {variant: 'success', label: 'Accepted', icon: CheckIcon},
  {variant: 'neutral', label: 'Pending', icon: ClockIcon},
  {variant: 'error', label: 'Rejected', icon: XMarkIcon},
] as const;
const grid = {display: 'grid', gridTemplateColumns: 'repeat(3, max-content)', alignItems: 'center', gap: 'var(--spacing-6)'};

const fixtures: readonly Fixture[] = [
  story('VariantsAndSizes', () => h('div', {style: grid}, statuses.flatMap(({variant, label}) =>
    (['xsm', 'lg', 'xl'] as const).map(size => avatar({key: `${variant}-${size}`, name: `${variant} ${size}`, size, tooltip: false},
      () => dot({variant, label}),
    )),
  ))),
  story('DistinctCustomIcons', () => h('div', {style: grid}, custom.map(({variant, label, icon}) =>
    avatar({name: label, size: 'xl', tooltip: false}, () => dot({variant, label}, icon)),
  ))),
  story('NarrowContainer', () => row(statuses.map(({variant, label}) =>
    avatar({name: label, size: 'lg', tooltip: false}, () => dot({variant, label})),
  ), {flexWrap: 'wrap', width: '320px', maxWidth: '100%'})),
];

export default fixtures;
