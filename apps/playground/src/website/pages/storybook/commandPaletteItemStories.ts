// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, type VNodeChild} from 'vue';
import {CommandPaletteItem, CommandPaletteList, Kbd, type CommandPaletteItemProps} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';
import {noop, paletteStory} from './commandPaletteStoryHelpers';

function item(value: string, label: string, props: Partial<CommandPaletteItemProps> = {}, shortcut?: string) {
  return h(CommandPaletteItem, {value, onSelect: noop, ...props}, {
    default: () => [label, shortcut ? h(Kbd, {keys: shortcut}) : null],
  });
}
function list(label: string, children: VNodeChild[]) {
  return h(CommandPaletteList, {label, style: {inlineSize: 'min(22rem, calc(100vw - 4rem))'}}, {default: () => children});
}
const stories: readonly Fixture[] = [
  paletteStory('States', () => list('Command item states', [
    item('open-file', 'Open file', {}, 'mod+o'), item('search-files', 'Search files', {isHighlighted: true}),
    item('settings', 'Settings', {isSelected: true}), item('archived', 'Archived command', {isDisabled: true}),
  ]), 'centered'),
  paletteStory('CombinedAndLong', () => list('Combined and long command item states', [
    item('selected-highlighted', 'Selected and highlighted', {isHighlighted: true, isSelected: true}),
    item('long-label', 'Review every pending workspace configuration change before continuing', {}, 'mod+shift+p'),
  ]), 'centered'),
];
export default stories;
