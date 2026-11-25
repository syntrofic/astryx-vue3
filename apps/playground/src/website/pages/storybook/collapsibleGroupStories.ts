// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Core/CollapsibleGroup in Astryx Storybook v0.7.17 (MIT).

import {defineComponent, h} from 'vue';
import {Collapsible, CollapsibleGroup, Heading, VStack, type CollapsibleGroupProps} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';

type Case = {
  name: string;
  heading: string;
  props: CollapsibleGroupProps;
  rows: readonly [trigger: string, value: string, body: string][];
};
const cases: readonly Case[] = [
  {
    name: 'single', heading: 'Single selection with leading chevrons',
    props: {type: 'single', hasDividers: true, chevronPosition: 'start', defaultValue: 'profile'},
    rows: [
      ['Profile settings', 'profile', 'Update the profile details shown to other people.'],
      ['Privacy settings', 'privacy', 'Choose who can see profile activity.'],
    ],
  },
  {
    name: 'multiple', heading: 'Multiple selection with compact rows',
    props: {type: 'multiple', hasDividers: true, density: 'compact', defaultValue: ['deployment', 'logs']},
    rows: [
      ['Deployment details', 'deployment', 'The current release is available to everyone.'],
      ['Environment variables', 'environment', 'Twelve variables are configured.'],
      ['Build logs', 'logs', 'The latest build completed successfully.'],
    ],
  },
  {
    name: 'plain', heading: 'Plain group with default unpadded rows',
    props: {type: 'single', defaultValue: 'access'},
    rows: [
      ['Account access', 'access', 'People with access can sign in to this workspace.'],
      ['Notifications', 'notifications', 'Email notifications are sent for important changes.'],
    ],
  },
  {
    name: 'spacious', heading: 'Spacious group without dividers',
    props: {type: 'multiple', density: 'spacious', defaultValue: ['retention']},
    rows: [
      ['Data retention', 'retention', 'Records are retained for the configured period.'],
      ['Audit exports', 'exports', 'Exports are available to workspace administrators.'],
    ],
  },
];
const view = defineComponent({
  name: 'CollapsibleGroupAuditMatrix',
  setup: () => () => h(VStack, {gap: 6, style: {
    backgroundColor: 'var(--color-background-body)', color: 'var(--color-text-primary)',
    fontFamily: 'var(--font-family-body)', maxWidth: '720px', padding: 'var(--spacing-6)',
  }}, {
    default: () => cases.map(({name, heading, props, rows}) => {
      const id = `collapsible-group-${name}-heading`;
      return h('section', {key: name, 'aria-labelledby': id}, [h(VStack, {gap: 2}, {
        default: () => [
          h(Heading, {id, level: 2}, {default: () => heading}),
          h(CollapsibleGroup, props, {default: () => rows.map(([trigger, value, body]) =>
            h(Collapsible, {key: value, trigger, value}, {default: () =>
              h('p', {style: {color: 'var(--color-text-secondary)', marginBlock: 0}}, body)}))}),
        ],
      })]);
    }),
  }),
});

const stories: readonly Fixture[] = [{name: 'AuditMatrix', layout: 'centered', view}];
export default stories;
