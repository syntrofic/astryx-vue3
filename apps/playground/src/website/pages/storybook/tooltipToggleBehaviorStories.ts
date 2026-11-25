// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, ref} from 'vue';
import {ClickableCard} from '@syntrofic/core/ClickableCard';
import {InfoTip} from '@syntrofic/core/InfoTip';
import {HStack, VStack} from '@syntrofic/core/Layout';
import type {Fixture} from './storyCatalog';
import {padded, tooltip, tooltipStory as story} from './tooltipStoryHelpers';

const help = 'Rows are ranked by how many places import the icon';
const info = () => h(InfoTip, {content: help, label: 'What is this?'});

const fixtures: readonly Fixture[] = [
  story('ButtonToggle', () => () => padded([info()])),
  story('InAClickableCard', () => {
    const opened = ref(0);
    return () => h('div', {style: {padding: '100px', maxWidth: '360px'}}, [
      h(VStack, {gap: 2}, {default: () => [
        h(ClickableCard, {label: 'Icon usage', onClick: () => { opened.value++; }}, {
          default: () => h(HStack, {gap: 1, vAlign: 'center'}, {
            default: () => ['Icon usage', info()],
          }),
        }),
        h('span', `Card opened ${opened.value} times`),
      ]}),
    ]);
  }),
  story('TriggerBehaviors', () => () => padded([
    h(VStack, {gap: 4}, {default: () => [
      tooltip({content: 'Adaptive: a tap opens it', delay: 0}, () => h('span', {tabindex: 0}, 'Adaptive term')),
      h(InfoTip, {content: 'Toggle: a press pins it', label: 'Toggle term'}),
    ]}),
  ])),
];

export default fixtures;
