// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, shallowRef, type VNodeChild} from 'vue';
import {BottomSheet, type StandaloneBottomSheetProps} from '@syntrofic/core/BottomSheet';
import {Button, type ButtonProps} from '@syntrofic/core/Button';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';
import {Section} from '@syntrofic/core/Section';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {bottomSheetStory} from './bottomSheetStorySupport';
export {sheetHeading as heading, supportingText as supporting} from './bottomSheetStorySupport';
import type {Fixture} from './storyCatalog';

export const button = (label: string, onClick?: () => void, extra: Partial<ButtonProps> = {}) =>
  h(Button, {label, onClick, ...extra});
export const body = (copy: string) => h(Text, {type: 'body'}, () => copy);
export const textLabel = (copy: string) => h(Text, {type: 'label'}, () => copy);
export const stack = (children: VNodeChild[], gap: 0.5 | 1 | 2 | 3 | 4 = 3) =>
  h(VStack, {gap}, {default: () => children});
export const row = (children: VNodeChild[], hAlign?: 'end', vAlign?: 'center') =>
  h(HStack, {gap: 2, hAlign, vAlign}, {default: () => children});
export const actions = (...children: VNodeChild[]) => row(children, 'end');

export function panel(options: StandaloneBottomSheetProps & {key?: string}, render: () => VNodeChild, gap: 2 | 3 | 4 = 3) {
  return h(BottomSheet, {height: 'hug', ...options}, {
    default: () => h(Section, {padding: 4}, {default: () => h(VStack, {gap}, {default: render})}),
  });
}

export function sheetSteps<T extends string>() {
  const step = shallowRef<T | null>(null);
  return {
    set: (value: T | null) => { step.value = value; },
    props: (key: T) => ({
      isOpen: step.value === key,
      onOpenChange: (open: boolean) => { if (!open && step.value === key) step.value = null; },
    }),
  };
}

export function radio(label: string, value: string, onChange: (next: string) => void, options: [string, string][]) {
  return h(RadioList, {
    label, isLabelHidden: true, value, onChange: (next: string | null) => { if (next !== null) onChange(next); },
  }, {default: () => options.map(([key, label]) => h(RadioListItem, {key, value: key, label}))});
}

export function sheetStory(
  name: string,
  setup: () => () => VNodeChild,
  options: {title?: string; padding: number; play?: Fixture['play']},
): Fixture {
  return bottomSheetStory(name, setup, options);
}
