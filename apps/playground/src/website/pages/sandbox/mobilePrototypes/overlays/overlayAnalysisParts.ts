// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, type FunctionalComponent} from 'vue';
import {Card} from '@syntrofic/core/Card';
import {List, ListItem} from '@syntrofic/core/List';
import {MetadataList, MetadataListItem} from '@syntrofic/core/MetadataList';
import {Text} from '@syntrofic/core/Text';
import {Token} from '@syntrofic/core/Token';

export const ASection: FunctionalComponent<{title: string}> = ({title}, {slots}) => h('div', {
  style: {display: 'flex', flexDirection: 'column', gap: '12px'},
}, [
  h(Text, {type: 'large', weight: 'semibold'}, {default: () => title}),
  slots.default?.(),
]);
ASection.props = ['title'];

export const Principle: FunctionalComponent<{n: number; title: string}> = ({n, title}, {slots}) => h('div', {
  style: {display: 'flex', gap: '12px', alignItems: 'flex-start'},
}, [
  h('span', {
    style: {
      flexShrink: 0, width: '22px', height: '22px', borderRadius: '999px',
      background: 'var(--color-background-muted)', color: 'var(--color-text-secondary)',
      fontSize: '12px', fontWeight: 600, display: 'inline-flex',
      alignItems: 'center', justifyContent: 'center',
    },
  }, n),
  h('div', {style: {display: 'flex', flexDirection: 'column', gap: '2px'}}, [
    h(Text, {type: 'body', weight: 'semibold'}, {default: () => title}),
    h(Text, {type: 'supporting', color: 'secondary'}, slots),
  ]),
]);
Principle.props = ['n', 'title'];

export const SystemCard: FunctionalComponent<{name: string; ships: string; points: string[]; steal: string}> =
  ({name, ships, points, steal}) => h(Card, null, {default: () => [
    h('div', {style: {
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap',
    }}, [
      h(Text, {type: 'body', weight: 'semibold'}, {default: () => name}),
      h(Token, {label: ships, size: 'sm'}),
    ]),
    h('div', {style: {marginTop: '8px'}}, [
      h(List, {listStyle: 'disc', density: 'compact'}, {default: () => points.map(label => h(ListItem, {key: label, label}))}),
    ]),
    h('div', {style: {marginTop: '8px'}}, [
      h(Text, {type: 'supporting'}, {default: () => [h('b', 'Steal:'), ` ${steal}`]}),
    ]),
  ]});
SystemCard.props = ['name', 'ships', 'points', 'steal'];

export const SpecList: FunctionalComponent<{rows: [string, string][]}> = ({rows}) =>
  h(Card, null, {default: () => h(MetadataList, {label: {position: 'start'}}, {
    default: () => rows.map(([label, value]) => h(MetadataListItem, {key: label, label}, {default: () => value})),
  })});
SpecList.props = ['rows'];
