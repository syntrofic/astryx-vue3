// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, ref, type PropType, type VNodeChild} from 'vue';
import {SyntaxTheme, type SyntaxThemeDefinition} from '@syntrofic/core/theme/syntax';
import {CodeEditor} from '@syntrofic/lab';
import {allSyntaxPresets, cyberpunk, individualThemes, sampleCode, shortCode} from './codeThemeStoryData';
import type {Fixture} from './storyCatalog';

const ThemedEditor = defineComponent({
  name: 'CodeEditorThemeExample',
  props: {
    theme: {type: Object as PropType<SyntaxThemeDefinition>, required: true},
    gallery: Boolean,
  },
  setup(props) {
    const value = ref(props.gallery ? shortCode : sampleCode);
    const editor = () => h(CodeEditor, {
      value: value.value, onChange: next => { value.value = next; },
      language: 'typescript', label: 'Code editor', hasLineNumbers: true,
    });
    return () => h(SyntaxTheme, {theme: props.theme}, {
      default: () => props.gallery ? h('div', [
        h('div', {style: {
          fontSize: '11px', fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: '4px', fontFamily: 'monospace',
        }}, props.theme.name),
        editor(),
      ]) : editor(),
    });
  },
});
const fixture = (name: string, render: () => VNodeChild, layout?: Fixture['layout']): Fixture => ({
  name, layout, view: defineComponent({name: `CodeEditorThemeStory${name}`, setup: () => render}),
});

const stories: readonly Fixture[] = [
  ...individualThemes.map(([name, theme]) => fixture(name, () => h(ThemedEditor, {theme}))),
  fixture('AllThemesGallery', () => h('div', {
    style: {display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', padding: '16px'},
  }, allSyntaxPresets.map(theme => h(ThemedEditor, {key: theme.name, theme, gallery: true}))), 'fullscreen'),
  fixture('CustomTheme', () => h(ThemedEditor, {theme: cyberpunk})),
];

export default stories;
