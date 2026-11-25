// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
import {CommandPaletteEmpty, InternationalizationProvider, Link, createStaticSource} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';
import {inlinePalette, matrixPanel, matrixStyle, paletteStory} from './commandPaletteStoryHelpers';

const source = createStaticSource([]);
const props = {role: 'region', width: '100%', maxHeight: 320};
const path = '/workspace/design-system/packages/core/src/CommandPalette/__fixtures__/empty-results/';
const overrides = {fr: {
  '@astryx.commandPalette.emptyBootstrap': 'Commencez à saisir pour rechercher parmi les commandes disponibles',
  '@astryx.commandPalette.emptySearch': 'Aucune commande ne correspond à votre recherche',
}};
const stories: readonly Fixture[] = [
  paletteStory('ContentMatrix', () => h('div', {style: matrixStyle}, [
    matrixPanel('Translated built-in text', h(InternationalizationProvider, {locale: 'fr', overrides}, {
      default: () => inlinePalette(source, {...props, label: 'Translated empty command palette'}),
    })),
    matrixPanel('Long unbroken text', inlinePalette(source, {...props, label: 'Long empty command palette',
      emptyBootstrapText: 'No files in ' + path, emptySearchText: 'No files match ' + path})),
    matrixPanel('Standalone rich content', h(CommandPaletteEmpty, null, {default: () => h('span', [
      'No saved searches yet. ', h(Link, {href: '#create-saved-search'}, {default: () => 'Create a saved search'}),
    ])})),
  ])),
];
export default stories;
