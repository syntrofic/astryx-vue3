// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, type Component, type VNodeChild} from 'vue';
import {Icon} from '@syntrofic/core/Icon';
import {MetadataList, MetadataListItem, type MetadataListProps} from '@syntrofic/core/MetadataList';
import {Token} from '@syntrofic/core/Token';
import {CalendarIcon, InformationCircleIcon, TagIcon} from './centerMetadataStoryIcons';
import type {Fixture} from './storyCatalog';

type Item = [label: string, value: string | (() => VNodeChild), icon?: Component];
const name: Item = ['Name', 'MetadataList'];
const status: Item = ['Status', 'Active'];
const owner: Item = ['Owner', 'Joey'];
const created: Item = ['Created', 'Jan 15, 2026'];
const priority: Item = ['Priority', 'Tier 1'];
const basic = [name, status, owner];
const tags = () => h('span', {style: {display: 'flex', gap: '4px'}}, [h(Token, {label: 'component'}), h(Token, {label: 'astryx'})]);
const tagItem: Item = ['Tags', tags];

function fixture(name: string, props: MetadataListProps, items: Item[], hasTitle = false): Fixture {
  const defaults = {columns: 'single', orientation: 'vertical', ...props} satisfies MetadataListProps;
  return {
    name, props: defaults, argOptions: {columns: ['single', 'multi', 2, 3], orientation: ['vertical', 'horizontal']},
    view: defineComponent({
      name: `MetadataListStory${name}`, inheritAttrs: false,
      setup(_, {attrs}) {
        return () => h(MetadataList, {...defaults, ...attrs}, {
          ...(hasTitle ? {title: () => h('strong', 'Component Details')} : {}),
          default: () => items.map(([label, value, icon]) => h(MetadataListItem, {
            key: label, label, icon: icon ? h(Icon, {icon, size: 'sm'}) : undefined,
          }, {default: () => typeof value === 'function' ? value() : value})),
        });
      },
    }),
  };
}

const stories: readonly Fixture[] = [
  fixture('Basic', {}, basic),
  fixture('MultiColumn', {columns: 'multi'}, [...basic, created, tagItem, priority]),
  fixture('WithTitle', {columns: 'multi'}, [...basic, created], true),
  fixture('Horizontal', {orientation: 'horizontal'}, [status, ['Type', 'Premium'], owner, created]),
  fixture('StackedLabelsSingleColumn', {label: {position: 'top'}}, [...basic, tagItem]),
  fixture('ShowMore', {maxNumOfItems: 3}, [...basic, created, ['Updated', 'Mar 26, 2026'], priority]),
  fixture('TwoColumns', {columns: 2}, [...basic, priority]),
  fixture('CustomLabelWidth', {label: {width: 200}}, [
    ['Full Name', 'MetadataList Component'], ['Current Status', 'Active'], ['Primary Owner', 'Joey'],
  ]),
  fixture('MultiColumnSideLabels', {columns: 'multi', label: {position: 'start'}}, [...basic, created]),
  fixture('WithIcons', {columns: 'multi'}, [
    ['Information', 'Important details about this component', InformationCircleIcon],
    ['Created', 'January 1, 2023', CalendarIcon],
    ['Tags', tags, TagIcon],
  ]),
];
export default stories;
