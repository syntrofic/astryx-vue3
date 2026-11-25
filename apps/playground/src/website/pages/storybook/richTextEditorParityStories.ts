// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h} from 'vue';
import {Markdown} from '@syntrofic/core';
import {defineTheme, Theme, useTheme} from '@syntrofic/core/theme';
import {RichTextEditor, RichTextView, markdownToEditorStateJSON} from '@syntrofic/richtext';
import RichTextEditorParity from './richTextEditorParityStory.vue';
import type {Fixture} from './storyCatalog';

const inPlaceFrame = {marginInline: 'calc(-1 * (var(--spacing-2) + var(--border-width)))'};

function comparison(
  name: string,
  title: string,
  view: 'side-by-side' | 'toggle' | 'overlay',
  hostWidth: 'fill' | '680px',
  isLongDocument = false,
): Fixture {
  return {
    name, title,
    view: RichTextEditorParity,
    props: {view, hostWidth, isLongDocument, hasPlugins: true},
    argOptions: {view: ['side-by-side', 'toggle', 'overlay'], hostWidth: ['fill', '680px']},
  };
}

const wideTheme = defineTheme({name: 'wide-number-marker-parity', typography: {scale: {base: 16, ratio: 1.2}}});
const WIDE_MARKER_SOURCE = [
  'Reference paragraph.',
  '',
  '9. Short decimal',
  '',
  'A paragraph separates lists.',
  '',
  '999. Before four digits',
  '1000. Four digits',
  '      1. Nested under four digits',
  '1001. Sibling after four digits',
  '',
  'Another separate list.',
  '',
  '2024. Year counter',
  '',
  'The widest decimal supported by Markdown source syntax.',
  '',
  '999999999. Nine digits',
  '',
  'Nested counters resolve from their parent text line.',
  '',
  '1. Outer parent',
  '   1. Middle parent',
  '      1. Short roman',
  '2. Other outer parent',
  '   1. Other middle parent',
  '',
  '      27. Before long roman',
  '      28. Long roman',
  '      29. After long roman',
  '',
  'A still wider roman counter.',
  '',
  '1. Last outer parent',
  '   1. Last middle parent',
  '',
  '      1888. Much wider roman',
].join('\n');

const MIXED_MARKER_SOURCE = [
  'Reference paragraph.',
  '',
  '- Outer bullet',
  '  - Inner bullet',
  '',
  '    388. Mixed roman counter',
  '    389. Roman sibling',
].join('\n');

const TASK_PARENT_MARKER_SOURCE = [
  'Reference paragraph.',
  '',
  '- [ ] Outer task',
  '  - [x] Inner task',
  '',
  '    388. Task roman counter',
  '    389. Task roman sibling',
].join('\n');

function markerStory(name: string, title: string, source: string): Fixture {
  return {name, title, view: defineComponent({
    setup() {
      const theme = useTheme();
      const state = markdownToEditorStateJSON(source);
      const surface = {minWidth: '0', paddingInline: '96px',
        fontSize: 'var(--text-body-size)', lineHeight: 'var(--text-body-leading)'};
      return () => h(Theme, {theme: wideTheme, mode: theme.mode}, {default: () => h('div', {
        style: {display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
          gap: 'var(--spacing-4)'},
      }, [
        h('div', {'data-wide-marker-surface': 'markdown', style: surface}, [h(Markdown, {children: source})]),
        h('div', {'data-wide-marker-surface': 'view', style: surface}, [h(RichTextView, {value: state})]),
        h('div', {'data-wide-marker-surface': 'editor', style: surface}, [
          h(RichTextEditor, {label: 'Wide counters', isLabelHidden: true, defaultValue: state, xstyle: inPlaceFrame}),
        ]),
      ])});
    },
  })};
}

export const richTextEditorParityStories = [
  comparison('MarkdownParity', 'Markdown parity: side by side', 'side-by-side', 'fill'),
  markerStory('MarkdownParityWideNumberMarkers', 'Markdown parity: wide number markers at 16px', WIDE_MARKER_SOURCE),
  markerStory('MarkdownParityMixedNumberMarkers', 'Markdown parity: mixed nested number markers at 16px', MIXED_MARKER_SOURCE),
  markerStory('MarkdownParityTaskParentNumberMarkers', 'Markdown parity: pure task-parent number markers at 16px', TASK_PARENT_MARKER_SOURCE),
  comparison('MarkdownParityToggle', 'Markdown parity: read/edit toggle', 'toggle', '680px'),
  comparison('MarkdownParityOverlay', 'Markdown parity: overlay', 'overlay', '680px'),
  comparison('MarkdownParityLongDocument', 'Markdown parity: long document', 'toggle', '680px', true),
] as const;
