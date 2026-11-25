// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, defineComponent, h, ref, shallowRef} from 'vue';
import {Button, Markdown, Text} from '@syntrofic/core';
import {createMarkdownPlugin, type MarkdownExtensionNode} from '@syntrofic/core/Markdown/plugins';
import {
  RichTextEditor, RichTextEditorToolbar, RichTextView, createRichTextExtension,
  editorStateJSONToMarkdown, markdownToEditorStateJSON, type RichTextEditorRef,
} from '@syntrofic/richtext';
import type {Fixture} from './storyCatalog';

function createDemoPlugins<const Mention extends string, const Note extends string>(
  mentionName: Mention,
  noteName: Note,
  sandbox: boolean,
) {
  type MentionNode = MarkdownExtensionNode<Mention, 'mention', {readonly handle: string}, 'inline'>;
  type NoteNode = MarkdownExtensionNode<Note, 'note', {readonly body: string}, 'block'>;

  const mentions = createMarkdownPlugin<Mention, MentionNode>({
    name: mentionName, apiVersion: 1, parseKey: 'v1',
    syntax: {inline: [{
      startsWith: ['@{'], maxSpan: 64,
      tokenize({source, offset, end}) {
        const close = source.indexOf('}', offset + 2);
        if (close < 0 || close >= end) return {status: 'no-match'};
        return {status: 'match', end: close + 1, node: {
          type: 'extension', plugin: mentionName, name: 'mention', display: 'inline',
          data: {handle: source.slice(offset + 2, close)},
        }};
      },
    }]},
    renderers: {mention: {
      render: ({node}) => h('a', {
        href: `#people/${node.data.handle}`, 'data-mention': sandbox ? node.data.handle : undefined,
      }, `@${node.data.handle}`),
      toText: node => `@${node.data.handle}`,
    }},
  });
  const notes = createMarkdownPlugin<Note, NoteNode>({
    name: noteName, apiVersion: 1, parseKey: 'v1',
    syntax: {block: [{
      startsWith: [':::note'], maxSpan: 400,
      tokenize({source, offset, end}) {
        const close = source.indexOf('\n:::', offset);
        if (close < 0 || close + 4 > end) return {status: 'no-match'};
        return {status: 'match', end: close + 4, node: {
          type: 'extension', plugin: noteName, name: 'note', display: 'block',
          data: {body: source.slice(offset + 8, close)},
        }};
      },
    }]},
    renderers: {note: {
      render: ({node}) => h(sandbox ? 'div' : 'aside', {
        role: sandbox ? 'note' : undefined, 'aria-label': 'Note', 'data-note': sandbox ? '' : undefined,
      }, node.data.body),
      toText: node => node.data.body,
    }},
  });
  const plugins = [mentions, notes];
  return {plugins, extensions: plugins.map(createRichTextExtension)};
}

const sandbox = createDemoPlugins('sandbox-mentions', 'sandbox-notes', true);
const story = createDemoPlugins('story-mentions', 'story-notes', false);
const shouting = createMarkdownPlugin({name: 'story-shouting', apiVersion: 1, transform: root => root});
const sandboxMarkdown = [
  'Ping @{ada} about the review.',
  '',
  ':::note',
  'Ship on Thursday',
  ':::',
  '',
  'Then @{grace} signs off, *with thanks to @{linus}*.',
  '',
].join('\n');
const importMarkdown = [
  'Ping @{ada} about the review.',
  '',
  'Marks stay around nodes: *see @{grace} here*, **ask @{linus}**, and ~~not @{old}~~.',
  'Inside link text a mention stays text, as in Markdown: [ask @{ada}](https://example.com).',
  'Code is never a node: `@{ada}` stays code.',
  'This line ends a paragraph',
  ':::note',
  'and this note starts on the next line.',
  ':::',
  '',
].join('\n');

const column = {display: 'grid', gap: '8px', alignContent: 'start'};
const box = {
  fontFamily: 'var(--font-family-code)', minWidth: 0, boxSizing: 'border-box',
  background: 'var(--color-background-muted)', color: 'var(--color-text-primary)',
  border: '1px solid var(--color-border)', borderRadius: 'var(--radius-element)',
  padding: 'var(--spacing-3)', margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere',
} as const;
const cell = {textAlign: 'start', padding: 'var(--spacing-2)', borderBlockEnd: '1px solid var(--color-border)'} as const;
const label = (value: string) => h(Text, {type: 'label'}, {default: () => value});

interface NodeFacts {
  type?: string;
  plugin?: string;
  display?: string;
  format?: number;
  source?: string;
  children?: NodeFacts[];
}
function recognized(json: string) {
  const found: Array<{plugin?: string; display?: string; source?: string; marks: string}> = [];
  const formats = [[1, 'bold'], [2, 'italic'], [4, 'strikethrough']] as const;
  function visit(node: NodeFacts) {
    if (node.type === 'astryx-markdown-extension') {
      const marks = formats.filter(([bit]) => ((node.format ?? 0) & bit) !== 0).map(([, name]) => name);
      found.push({plugin: node.plugin, display: node.display, source: node.source, marks: marks.join(', ') || 'none'});
    }
    node.children?.forEach(visit);
  }
  visit((JSON.parse(json) as {root: NodeFacts}).root);
  return found;
}

const MarkdownPlugins: Fixture = {
  name: 'MarkdownPlugins', title: 'Markdown plugins',
  view: defineComponent({
    setup() {
      const value = markdownToEditorStateJSON(sandboxMarkdown, {extensions: sandbox.extensions});
      const first = shallowRef<RichTextEditorRef>();
      const paste = shallowRef<RichTextEditorRef>();
      const output = ref('');
      return () => h('div', {style: {display: 'grid', gap: '24px', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))'}}, [
        h('section', {style: column, 'data-plugin-surface': 'markdown'}, [
          h('div', 'Markdown'), h(Markdown, {plugins: sandbox.plugins}, {default: () => sandboxMarkdown}),
        ]),
        h('section', {style: column, 'data-plugin-surface': 'view'}, [
          h('div', 'RichTextView'), h(RichTextView, {value, markdownExtensions: sandbox.extensions}),
        ]),
        h('section', {style: column, 'data-plugin-surface': 'editor'}, [
          h(RichTextEditor, {label: 'Editor', ref: first, defaultValue: value, markdownExtensions: sandbox.extensions},
            {toolbar: () => h(RichTextEditorToolbar)}),
          h('button', {type: 'button', onClick: () => {
            output.value = [first.value, paste.value].map(editor => editor?.getMarkdown() ?? '').join('\n---\n');
          }}, 'Show Markdown'),
          h('pre', {'data-markdown-output': '', style: box}, output.value),
        ]),
        h('section', {style: column, 'data-plugin-surface': 'paste-with'}, [
          h(RichTextEditor, {label: 'Paste target with the plugins', ref: paste, markdownExtensions: sandbox.extensions}),
        ]),
        h('section', {style: column, 'data-plugin-surface': 'paste-without'}, [
          h(RichTextEditor, {label: 'Paste target without the plugins'}),
        ]),
      ]);
    },
  }),
};

const MarkdownPluginsImportExport: Fixture = {
  name: 'MarkdownPluginsImportExport', title: 'Markdown plugins: import and export',
  view: defineComponent({
    setup() {
      const markdown = ref(importMarkdown);
      const json = computed(() => markdownToEditorStateJSON(markdown.value, {extensions: story.extensions}));
      const exported = computed(() => editorStateJSONToMarkdown(json.value));
      const nodes = computed(() => recognized(json.value));
      const editor = shallowRef<RichTextEditorRef>();
      const edited = ref('');
      let refusal: string;
      try {
        createRichTextExtension(shouting);
        refusal = 'adopted';
      } catch (error) {
        refusal = error instanceof Error ? `${error.name}: ${error.message}` : '';
      }
      return () => h('div', {style: {...column, gap: '24px'}}, [
        h('section', {style: {display: 'grid', gap: '16px', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))'}}, [
          h('label', {style: column}, [
            label('Markdown in'),
            h('textarea', {rows: 12, value: markdown.value, style: box, 'data-plugins-input': '',
              onInput: (event: Event) => {markdown.value = (event.currentTarget as HTMLTextAreaElement).value;}}),
          ]),
          h('div', {style: column}, [
            h(Text, {type: 'label'}, {default: () => [
              'Markdown out ', h('strong', {'data-plugins-identical': ''},
                exported.value === markdown.value ? '— identical, byte for byte' : '— differs from the input'),
            ]}),
            h('pre', {style: box, 'data-plugins-output': ''}, exported.value),
          ]),
        ]),
        h('section', {style: column}, [
          label('Plugin nodes RichText recognized'),
          h('table', {style: {borderCollapse: 'collapse', width: '100%'}, 'data-plugins-nodes': ''}, [
            h('thead', [h('tr', ['Plugin', 'Display', 'Source', 'Marks around it'].map(title => h('th', {style: cell}, title)))]),
            h('tbody', nodes.value.map((node, index) => h('tr', {key: index}, [
              h('td', {style: cell}, node.plugin), h('td', {style: cell}, node.display),
              h('td', {style: cell}, [h('code', node.source)]), h('td', {style: cell}, node.marks),
            ]))),
          ]),
        ]),
        h('section', {style: column}, [
          label('Edit the text around the nodes, then export. The editor is given the same extensions, so each node renders as Markdown renders it.'),
          h(RichTextEditor, {key: json.value, label: 'Editor', ref: editor, defaultValue: json.value, markdownExtensions: story.extensions}),
          h('div', [h(Button, {label: 'Export', variant: 'secondary', onClick: () => {edited.value = editor.value?.getMarkdown() ?? '';}})]),
          h('pre', {style: box, 'data-plugins-edited': ''}, edited.value),
        ]),
        h('section', {style: column}, [
          label('A plugin with a transform is refused'),
          h('pre', {style: box, 'data-plugins-refusal': ''}, refusal),
        ]),
      ]);
    },
  }),
};

export const richTextEditorPluginStories = [MarkdownPlugins, MarkdownPluginsImportExport] as const;
