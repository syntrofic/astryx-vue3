// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
import {CommandPaletteItem, CommandPaletteList, createStaticSource} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';
import {inlinePalette, noop, paletteStory} from './commandPaletteStoryHelpers';

const items = [{id: 'home', label: 'Go home'}, {id: 'settings', label: 'Open settings'}, {id: 'profile', label: 'View profile'}];
const scrolling = createStaticSource(Array.from({length: 24}, (_, index) => ({
  id: `command-${index + 1}`, label: `Command ${index + 1}`,
})));
const stories: readonly Fixture[] = [
  paletteStory('Default', () => h(CommandPaletteList, null, {default: () => items.map(item =>
    h(CommandPaletteItem, {key: item.id, value: item.id, onSelect: noop}, {default: () => item.label}))}), 'centered'),
  paletteStory('ScrollingResults', () => inlinePalette(scrolling, {width: 480, maxHeight: 320}), 'centered'),
];
export default stories;
