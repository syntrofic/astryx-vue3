// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, h} from 'vue';
import {Button, Icon, IconButton, Text, VStack, useClipboard} from '@syntrofic/core';
import {story} from './tableSatelliteStoryHelpers';

function clipboardStory(name: string, title: string, labeled = false, announce = 'Copied') {
  const props = {value: 'npm install @astryxdesign/core', announce, resetAfterMs: 2000};
  return story(name, attrs => {
    const args = computed(() => ({...props, ...attrs}));
    const {copy, isCopied} = useClipboard({
      announce: () => args.value.announce,
      resetAfterMs: () => args.value.resetAfterMs,
    });
    const copyValue = () => { void copy(args.value.value); };
    const icon = () => h(Icon, {icon: isCopied.value ? 'check' : 'copy', size: 'sm'});
    return () => labeled
      ? h(Button, {variant: 'secondary', size: 'sm', icon: icon(), label: isCopied.value ? 'Copied' : 'Copy link', onClick: copyValue})
      : h(VStack, {gap: 3}, {default: () => [
        h('div', {style: {display: 'flex', gap: '8px', alignItems: 'center'}}, [
          h(IconButton, {variant: 'ghost', size: 'sm', tooltip: 'Copy', label: isCopied.value ? 'Copied' : 'Copy',
            icon: icon(), onClick: copyValue}),
          h(Text, {type: 'supporting'}, {default: () => args.value.value}),
        ]),
        h(Text, {type: 'supporting'}, {default: () => 'isCopied: ' + String(isCopied.value)}),
      ]});
  }, {title, props, fullscreenArgs: ['value', 'announce', 'resetAfterMs']});
}

export default [
  clipboardStory('CopyIconButton', 'Copy icon button (common case)'),
  clipboardStory('CopyTextButton', 'Labeled copy button', true),
  clipboardStory('NoAnnounce', 'Without announcement', false, ''),
];
