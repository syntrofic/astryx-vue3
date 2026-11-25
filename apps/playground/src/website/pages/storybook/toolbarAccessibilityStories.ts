// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, type VNode} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {VStack} from '@syntrofic/core/Layout';
import {Toolbar} from '@syntrofic/core/Toolbar';
import type {Fixture} from './storyCatalog';
import {story} from './tableSatelliteStoryHelpers';

type Control = string | {label: string; isDisabled?: boolean};
const formatting = ['Bold', 'Italic', 'Underline'];
function example(name: string, label: string, start: Control[], end: Control[], direction: 'ltr' | 'rtl' = 'ltr',
  orientation: 'horizontal' | 'vertical' = 'horizontal') {
  const controls = (list: Control[]): VNode[] => list.map(control => {
    const props = typeof control === 'string' ? {label: control} : control;
    return h(Button, {key: props.label, variant: 'ghost', ...props});
  });
  return story(name, () => () => h('div', {dir: direction, style: {padding: '24px', maxWidth: '640px'}}, [
    h('button', {type: 'button'}, 'Before the toolbar'),
    h(Toolbar, {label, orientation}, {
      start: () => orientation === 'vertical'
        ? h(VStack, {gap: 1}, {default: () => controls(start)})
        : controls(start),
      ...(end.length ? {end: () => controls(end)} : {}),
    }),
    h('button', {type: 'button'}, 'After the toolbar'),
  ]));
}

export default [
  example('Horizontal', 'Text formatting', formatting, ['Settings']),
  example('HorizontalRtl', 'Text formatting', formatting, ['Settings'], 'rtl'),
  example('Vertical', 'Drawing tools', ['Select', 'Pen', 'Eraser'], [], 'ltr', 'vertical'),
  example('FirstControlDisabled', 'Edit actions', [{label: 'Undo', isDisabled: true}, 'Cut', 'Copy'], ['Paste']),
] satisfies readonly Fixture[];
