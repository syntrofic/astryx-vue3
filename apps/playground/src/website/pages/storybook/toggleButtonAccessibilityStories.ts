// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, ref} from 'vue';
import {ToggleButton} from '@syntrofic/core/ToggleButton';
import {BoldIcon} from './toggleButtonStoryIcons';
import {multipleGroup, singleGroup, toggleStory} from './toggleButtonStorySupport';
import type {Fixture} from './storyCatalog';

function standalone(name: string, title: string, initial: boolean,
  options: {isDisabled?: boolean; iconOnly?: boolean; compose?: boolean; tooltip?: string} = {}) {
  return toggleStory(name, action => {
    const pressed = ref(initial);
    const label = options.compose ? 'Bold formatting' : 'Bold';
    return () => h(ToggleButton, {
      label, isPressed: pressed.value, isDisabled: options.isDisabled,
      tooltip: options.tooltip, isIconOnly: options.iconOnly, icon: options.iconOnly ? h(BoldIcon) : undefined,
      onPressedChange: (value: boolean) => { pressed.value = value; action(label, value); },
    }, options.compose ? {default: () => label} : undefined);
  }, {title});
}

function single(name: string, title: string, pressed: boolean, groupDisabled = false, memberDisabled = false) {
  return toggleStory(name, action => singleGroup({label: 'View', isDisabled: groupDisabled}, pressed ? 'list' : null, action,
    () => h(ToggleButton, {value: 'list', label: 'List', isDisabled: memberDisabled})), {title});
}

function multiple(name: string, title: string, pressed: boolean) {
  return toggleStory(name, action => multipleGroup({label: 'Formatting'}, pressed ? ['bold'] : [], action,
    () => h(ToggleButton, {value: 'bold', label: 'Bold'})), {title});
}

const stories: readonly Fixture[] = [
  standalone('StandaloneUnpressed', 'a standalone text toggle that starts unpressed', false),
  standalone('StandalonePressed', 'a standalone text toggle that starts pressed', true),
  standalone('IconOnlyUnpressed', 'an icon-only toggle named by its label', false, {iconOnly: true}),
  standalone('ComposedLabelPressed', 'a pressed toggle whose custom visible content matches its name', true, {compose: true}),
  standalone('DisabledUnpressed', 'a disabled standalone toggle that stays focusable', false, {isDisabled: true}),
  standalone('DisabledWithTooltipPressed', 'an aria-disabled pressed toggle kept focusable by its explanation', true, {
    isDisabled: true, tooltip: 'Formatting is locked for this document',
  }),
  single('SingleGroupUnpressed', 'an unselected member of a single-selection ToggleButtonGroup', false),
  single('SingleGroupPressed', 'the selected member of a single-selection ToggleButtonGroup', true),
  single('SingleGroupMemberDisabled', 'a disabled member inside an enabled ToggleButtonGroup', false, false, true),
  single('SingleGroupDisabledMemberSilent', 'an otherwise enabled member inside a disabled ToggleButtonGroup', false, true),
  multiple('MultipleGroupUnpressed', 'an unselected member of a multiple-selection ToggleButtonGroup', false),
  multiple('MultipleGroupPressed', 'a selected member of a multiple-selection ToggleButtonGroup', true),
];

export default stories;
