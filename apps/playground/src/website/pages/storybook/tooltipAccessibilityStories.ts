// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, ref, type VNodeChild} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Tooltip, useTooltip} from '@syntrofic/core/Tooltip';
import type {Fixture} from './storyCatalog';
import {padded, tooltip, tooltipStory as story} from './tooltipStoryHelpers';

const hintId = 'tooltip-a11y-hint';

function frame(children: VNodeChild[]) {
  return padded([
    h('button', {type: 'button'}, 'Before the trigger'), ' ',
    ...children, ' ',
    h('button', {type: 'button'}, 'After the trigger'),
  ], 64);
}

const fixtures: readonly Fixture[] = [
  story('WrappedButton', () => () => frame([
    tooltip({content: 'Saves your changes to this draft'}, () => h(Button, {label: 'Save'})),
  ])),
  story('TextTrigger', () => () => frame([
    tooltip({content: 'Only you can see a draft'}, () => 'Draft'),
  ])),
  story('AnchorRefWithHint', () => {
    const anchorRef = ref<HTMLButtonElement | null>(null);
    return () => frame([
      h('button', {ref: anchorRef, type: 'button', 'aria-describedby': hintId}, 'Publish'),
      h(Tooltip, {anchorRef, content: 'Makes this page visible to everyone'}),
      h('span', {id: hintId}, ' Last published yesterday'),
    ]);
  }),
  story('UseTooltipHook', () => {
    const controller = useTooltip();
    return () => frame([
      h('button', {ref: controller.ref, type: 'button', 'aria-describedby': controller.describedBy}, 'Archive'),
      controller.renderTooltip('Moves this page out of the list'),
    ]);
  }),
];

export default fixtures;
