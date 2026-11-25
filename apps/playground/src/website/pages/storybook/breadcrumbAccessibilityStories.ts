// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h} from 'vue';
import type {Fixture} from './storyCatalog';
import {breadcrumbStory as story, crumb, trail} from './breadcrumbStoryHelpers';

const marker = {'data-a11y-breadcrumb': true};
const home = () => crumb('Home', {href: '/'});
const projects = () => crumb('Projects', {href: '/projects'});

const fixtures: readonly Fixture[] = [
  story('ExplicitCurrentDefault', () => trail([
    home(), projects(), crumb('Current page', {isCurrent: true}),
  ], marker)),
  story('AutoCurrentCustomLabelRtl', () => h('div', {dir: 'rtl'}, [
    trail([
      home(), projects(), crumb('Current page', {href: '/projects/current'}),
    ], {...marker, label: 'Project location', separator: '›', variant: 'supporting'}),
  ])),
  story('NoCurrentOptOut', () => trail([
    crumb('Home', {href: '/', isCurrent: false}),
    crumb('Archive', {href: '/archive', isCurrent: false}),
  ], marker)),
];

export default fixtures;
