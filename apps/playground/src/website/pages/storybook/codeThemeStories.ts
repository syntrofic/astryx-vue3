// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, type VNodeChild} from 'vue';
import {CodeBlock} from '@syntrofic/core/CodeBlock';
import {defineTheme, Theme} from '@syntrofic/core/theme';
import {dracula, nord, SyntaxTheme, type SyntaxThemeDefinition} from '@syntrofic/core/theme/syntax';
import {allSyntaxPresets, cyberpunk, individualThemes, sampleCode, shortCode} from './codeThemeStoryData';
import type {Fixture} from './storyCatalog';

const darkDev = defineTheme({
  name: 'dark-dev',
  syntax: dracula,
  tokens: {'--color-background-surface': '#282a36', '--color-text-primary': '#f8f8f2'},
});
const code = (value: string, title: string, hasLineNumbers = false) =>
  h(CodeBlock, {code: value, language: 'typescript', title, hasLineNumbers});
const themed = (theme: SyntaxThemeDefinition, render: () => VNodeChild, key?: string) =>
  h(SyntaxTheme, {theme, key}, {default: render});
const fixture = (name: string, render: () => VNodeChild, layout?: Fixture['layout']): Fixture => ({
  name, layout, view: defineComponent({name: `CodeThemeStory${name}`, setup: () => render}),
});

const stories: readonly Fixture[] = [
  ...individualThemes.map(([name, theme]) =>
    fixture(name, () => themed(theme, () => code(sampleCode, 'UserCard.tsx', true)))),
  fixture('AllThemesGallery', () => h('div', {
    style: {display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px'},
  }, allSyntaxPresets.map(theme => themed(theme, () => code(shortCode, theme.name, true), theme.name))), 'padded'),
  fixture('NestedOverride', () => themed(nord, () => h('div', {
    style: {display: 'flex', flexDirection: 'column', gap: '16px'},
  }, [
    code('// Inherits Nord from provider', 'nord (from provider)'),
    themed(dracula, () => code('// Inner provider overrides to Dracula', 'dracula (inner override)')),
  ]))),
  fixture('CustomTheme', () => themed(cyberpunk, () => code(sampleCode, 'Custom: Cyberpunk', true))),
  fixture('ThemeWithSyntaxDefaults', () => h(Theme, {theme: darkDev, mode: 'dark'}, {
    default: () => code(sampleCode, 'defineTheme with syntax: dracula', true),
  })),
];

export default stories;
