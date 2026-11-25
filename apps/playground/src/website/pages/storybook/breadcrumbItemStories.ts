// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h} from 'vue';
import {BreadcrumbMenuItem} from '@syntrofic/core/Breadcrumbs';
import {Icon} from '@syntrofic/core/Icon';
import {VStack} from '@syntrofic/core/Layout';
import type {Fixture} from './storyCatalog';
import {breadcrumbStory as story, crumb, trail} from './breadcrumbStoryHelpers';

const fixtures: readonly Fixture[] = [
  story('PublicStates', record => h(VStack, {gap: 4}, {default: () => [
    trail([
      crumb('Calendar', {href: '/calendar', startIcon: h(Icon, {icon: 'calendar', size: 'sm'})}),
      crumb('Refresh', {onClick: () => record('Refresh')}),
      crumb('Overview', {isCurrent: true}),
    ], {label: 'Link, action, and current breadcrumb items'}),
    trail([
      crumb('Home', {href: '/'}),
      crumb(h('span', 'Teams'), {isCurrent: true}, () => [
        h(BreadcrumbMenuItem, {label: 'Design'}),
        h(BreadcrumbMenuItem, {label: 'Engineering'}),
      ]),
    ], {label: 'Current breadcrumb item with a menu'}),
  ]}), {
    title: 'Public States',
    play: canvas => canvas.querySelector<HTMLButtonElement>(
      '.astryx-breadcrumb-item-menu-trigger[aria-expanded="false"]',
    )?.click(),
  }),
];

export default fixtures;
