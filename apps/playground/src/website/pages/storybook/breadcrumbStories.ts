// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h} from 'vue';
import {BreadcrumbMenuItem, type BreadcrumbMenuOption} from '@syntrofic/core/Breadcrumbs';
import {Icon} from '@syntrofic/core/Icon';
import {VStack} from '@syntrofic/core/Layout';
import {rtlStyles} from '@syntrofic/core/utils';
import type {Fixture} from './storyCatalog';
import {breadcrumbStory as story, crumb, trail} from './breadcrumbStoryHelpers';
import {Cog6ToothIcon, FolderIcon, HomeIcon} from './breadcrumbStoryIcons';

const home = () => crumb('Home', {href: '/'});
const projects = () => crumb('Projects', {href: '/projects'});
const current = (label: string) => crumb(label, {isCurrent: true});
const docs = () => [home(), crumb('Docs', {href: '/docs'}), current('API Reference')];

function teamMenu(record: (label: string) => void, disableEngineering = false): BreadcrumbMenuOption[] {
  return [
    {label: 'Design', onClick: () => record('go /team/design')},
    disableEngineering
      ? {label: 'Engineering', isDisabled: true}
      : {label: 'Engineering', onClick: () => record('go /team/eng')},
    {type: 'divider'},
    {label: 'Data', icon: 'chart', onClick: () => record('go /team/data')},
  ];
}

const fixtures: readonly Fixture[] = [
  story('Default', () => trail([home(), projects(), current('My Project')])),
  story('TwoLevels', () => trail([home(), current('Settings')])),
  story('AutoDetectCurrent', () => trail([home(), projects(), crumb('Auto Current')])),
  story('CustomSeparator', () => h(VStack, {gap: 3}, {default: () => [
    trail(docs(), {label: 'Automatic bidi separator', separator: '›'}),
    trail(docs(), {label: 'Explicitly mirrored separator'}, () => h('span', {class: rtlStyles.mirror}, '→')),
  ]})),
  story('WithIcons', () => trail([
    crumb('Home', {href: '/', startIcon: h(Icon, {icon: HomeIcon, size: 'sm'})}),
    crumb('Settings', {href: '/settings', startIcon: h(Icon, {icon: Cog6ToothIcon, size: 'sm'})}),
    current('Profile'),
  ])),
  story('WithOnClick', record => trail([
    crumb('Home', {href: '/', onClick: event => {
      event.preventDefault();
      record('Navigate to Home');
    }}),
    crumb('Projects', {href: '/projects', onClick: event => {
      event.preventDefault();
      record('Navigate to Projects');
    }}),
    current('Detail'),
  ])),
  story('DeepHierarchy', () => trail([
    home(),
    crumb('Products', {href: '/products'}),
    crumb('Electronics', {href: '/products/electronics'}),
    crumb('Phones', {href: '/products/electronics/phones'}),
    current('iPhone 15 Pro'),
  ])),
  story('SupportingVariant', () => trail([home(), projects(), current('My Project')], {variant: 'supporting'})),
  story('SupportingWithIcons', () => trail([
    crumb('Home', {href: '/', startIcon: h(Icon, {icon: HomeIcon, size: 'xsm'})}),
    crumb('Projects', {href: '/projects', startIcon: h(Icon, {icon: FolderIcon, size: 'xsm'})}),
    current('My Project'),
  ], {variant: 'supporting'})),
  story('CurrentOnMiddleItem', () => trail([
    home(), current('Projects'), crumb('Settings', {href: '/projects/my-project/settings'}),
  ])),
  story('MenuCrumb', record => trail([
    home(), crumb('Teams', {menu: teamMenu(record)}), current('Overview'),
  ])),
  story('MenuCrumbComposed', record => trail([
    home(),
    crumb('Project', {}, () => [
      h(BreadcrumbMenuItem, {label: 'Overview', onClick: () => record('overview')}),
      h(BreadcrumbMenuItem, {label: 'Settings', icon: 'gear', onClick: () => record('settings')}),
    ]),
    current('Details'),
  ])),
  story('MirroredIconSeparator', () => trail(docs(), {}, () => h(Icon, {
    icon: 'chevronRight', size: 'xsm', color: 'secondary', class: rtlStyles.mirror,
  }))),
  story('LongLabelsNarrow', () => h('div', {style: {width: '320px', outline: '1px dashed #ccc'}}, [
    trail([
      home(),
      crumb('Quarterly Financial Reconciliation', {href: '/reports'}),
      current('Consolidated Statement of Operations 2026 Q3'),
    ]),
  ])),
  story('SingleItem', () => trail([current('Only Page')])),
  story('MenuCrumbDisabledItem', record => trail([
    home(), crumb('Teams', {menu: teamMenu(record, true)}), current('Overview'),
  ]), {
    title: 'Menu Crumb (disabled item)',
    play: canvas => canvas.querySelector<HTMLElement>('nav button')?.click(),
  }),
];

export default fixtures;
