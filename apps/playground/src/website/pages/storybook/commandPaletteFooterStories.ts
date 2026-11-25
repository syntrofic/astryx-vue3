// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
import {CommandPalette, CommandPaletteFooter, InternationalizationProvider, createStaticSource} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';
import {noop, paletteStory} from './commandPaletteStoryHelpers';

const source = createStaticSource([{id: 'home', label: 'Go home'}, {id: 'settings', label: 'Open settings'}]);
const overrides = {fr: {
  '@astryx.commandPalette.footer.navigate': 'Parcourir les commandes',
  '@astryx.commandPalette.footer.select': 'Sélectionner la commande',
  '@astryx.commandPalette.footer.close': 'Fermer la palette de commandes',
}};
function palette(custom = false) {
  return h(CommandPalette, {isOpen: true, onOpenChange: noop, searchSource: source}, custom ? {
    footer: () => h(CommandPaletteFooter, null, {default: () => 'Type to filter available commands.'}),
  } : {});
}
const stories: readonly Fixture[] = [
  paletteStory('Default', () => palette(), 'centered'),
  paletteStory('CustomContent', () => palette(true), 'centered'),
  paletteStory('ExpandedText', () => h(InternationalizationProvider, {locale: 'fr', overrides}, {
    default: () => palette(),
  }), 'centered'),
];
export default stories;
