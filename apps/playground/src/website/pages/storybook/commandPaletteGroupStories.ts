// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
import {CommandPaletteGroup, CommandPaletteItem, CommandPaletteList} from '@syntrofic/core';
import {Theme} from '@syntrofic/core/theme';
import type {Fixture} from './storyCatalog';
import {groupHeadingTheme, noop, paletteStory} from './commandPaletteStoryHelpers';

const theme = groupHeadingTheme('command-palette-group-heading-audit');
function group(heading = 'Navigation') {
  return h(CommandPaletteList, {label: 'Grouped commands'}, {
    default: () => h(CommandPaletteGroup, {heading}, {
      default: () => ['Home', 'Settings', 'Profile'].map(label =>
        h(CommandPaletteItem, {key: label, value: label.toLowerCase(), onSelect: noop}, {default: () => label})),
    }),
  });
}
const stories: readonly Fixture[] = [
  paletteStory('Default', () => group(), 'centered'),
  paletteStory('ThemedHeading', () => h(Theme, {theme, mode: 'light'}, {default: () => group('Suggestions')}), 'centered'),
];
export default stories;
