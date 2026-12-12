// Copyright (c) Meta Platforms, Inc. and affiliates.
import {describe, expect, it, vi} from 'vitest';
import {defineComponent, h, nextTick, ref} from 'vue';
import {mount} from '@vue/test-utils';
import {createMarkdownPlugin, type MarkdownExtensionNode, type MarkdownPluginEntry} from '@syntrofic/core/Markdown/plugins';
import {
  createRichTextExtension, editorStateJSONToMarkdown, markdownToEditorStateJSON,
  RichTextExtensionError, type RichTextMarkdownExtension,
} from './markdown';
import RichTextEditor from './RichTextEditor.vue';
import RichTextView from './RichTextView.vue';
import {pluginsOf} from './markdownExtensions';
import {RichTextExtensionNode} from './markdownExtensionNode';
import {DEFAULT_TRANSFORMERS} from './markdownTable';
import type {RichTextEditorRef} from './RichTextEditor.types';

type MentionNode = MarkdownExtensionNode<
  'mentions',
  'mention',
  {readonly label: string},
  'inline'
>;
const mentions = createMarkdownPlugin<'mentions', MentionNode>({
  name: 'mentions',
  apiVersion: 1,
  parseKey: 'v1',
  syntax: {
    inline: [
      {
        startsWith: ['@{'],
        maxSpan: 80,
        tokenize({source, offset, end}) {
          const close = source.indexOf('}', offset + 2);
          if (close < 0 || close >= end) {
            return {status: 'no-match'};
          }
          return {
            status: 'match',
            end: close + 1,
            node: {
              type: 'extension',
              plugin: 'mentions',
              name: 'mention',
              display: 'inline',
              data: {label: source.slice(offset + 2, close)},
            },
          };
        },
      },
    ],
  },
  renderers: {
    mention: {
      render: ({node}) => h('mark', {'data-mention': node.data.label}, '@' + node.data.label),
      toText: node => `@${node.data.label}`,
    },
  },
});

const handWritten: RichTextMarkdownExtension = {name: 'mentions', plugin: mentions};
const extension = createRichTextExtension(mentions);
const transforming = createMarkdownPlugin({name: 'transforming', apiVersion: 1, transform: root => root});

describe('portable Markdown extensions', () => {
  it('exposes the same plugin on a frozen plain object', () => {
    expect(Object.isFrozen(extension)).toBe(true);
    expect(Object.keys(extension)).toEqual(['name', 'plugin']);
    expect(extension.plugin).toBe(mentions);
    expect(pluginsOf([{...extension}], [])).toEqual([mentions]);
    const old = {name: 'mentions', [Symbol.for('@syntrofic/richtext/markdown-extension/v1')]: mentions};
    expect(pluginsOf([old as unknown as RichTextMarkdownExtension], [])).toEqual([mentions]);
  });

  it.each([
    ['Hi @{ada}, see @{grace}.\n', 2],
    ['`@{ada}` then @{ada}.\n', 1],
    ['*emphasis @{inside} here* and **strong @{s}**.\n', 2],
    ['[x](https://example.com/@{ada}) then @{ada}.\n', 1],
    ['| a | b |\n| --- | --- |\n| @{cell} | x |\n', 1],
  ] as const)('keeps exact source when converting %s', (markdown, count) => {
    for (const extensions of [[handWritten], [extension]]) {
      const json = markdownToEditorStateJSON(markdown, {extensions});
      expect(json.match(/"type":"astryx-markdown-extension"/g)).toHaveLength(count);
      expect(editorStateJSONToMarkdown(json, {extensions})).toBe(markdown);
    }
  });

  it('rejects transformations, malformed plugins and duplicated plugin names even under aliases', () => {
    expect(() => createRichTextExtension(transforming)).toThrow(RichTextExtensionError);
    const read = (extensions: RichTextMarkdownExtension[]) => markdownToEditorStateJSON('x', {extensions});
    expect(() => read([{name: 'other', plugin: transforming}])).toThrow(
      expect.objectContaining({plugin: 'transforming', capability: 'transform', claimant: null}),
    );
    expect(() => read([{name: 'other', plugin: {name: 'other', apiVersion: 1} as MarkdownPluginEntry}]))
      .toThrow('createMarkdownPlugin()');
    expect(() => read([{...handWritten, name: 'other'}, extension])).toThrow(
      expect.objectContaining({plugin: 'mentions', capability: 'syntax'}),
    );
    const owning: (typeof DEFAULT_TRANSFORMERS)[number] = {
      dependencies: [RichTextExtensionNode], export: () => null, regExp: /(?!)/,
      replace: () => false, type: 'element',
    };
    expect(() => markdownToEditorStateJSON('x', {
      extensions: [handWritten], transformers: [...DEFAULT_TRANSFORMERS, owning],
    })).toThrow(/claim its nodes/);
  });

  it('checks plugin configuration in both surfaces before rendering a document with no mentions', () => {
    const value = markdownToEditorStateJSON('plain');
    const markdownExtensions = [{name: 'transforming', plugin: transforming}];
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      expect(() => mount(RichTextView, {props: {value, markdownExtensions}})).toThrow(RichTextExtensionError);
      expect(() => mount(RichTextEditor, {props: {label: 'Notes', defaultValue: value, markdownExtensions}}))
        .toThrow(RichTextExtensionError);
    } finally {
      warning.mockRestore();
    }
  });

  it('renders the same plugins in editor and view, restoring source after removal', async () => {
    const source = 'Hi **@{ada}**.\n';
    const value = markdownToEditorStateJSON(source, {extensions: [handWritten]});
    const enabled = ref(true);
    const editor = ref<RichTextEditorRef | null>(null);
    const Host = defineComponent({setup() {
      return () => {
        const markdownExtensions = enabled.value ? [handWritten] : [];
        return h('div', [
          h(RichTextView, {value, markdownExtensions}),
          h(RichTextEditor, {ref: editor, label: 'Notes', defaultValue: value, markdownExtensions}),
        ]);
      };
    }});
    const wrapper = mount(Host, {attachTo: document.body});
    try {
      await nextTick();
      await nextTick();
      expect(wrapper.findAll('strong mark[data-mention="ada"]')).toHaveLength(2);
      expect(editor.value?.getMarkdown()).toBe(source);
      enabled.value = false;
      await nextTick();
      expect(wrapper.find('mark').exists()).toBe(false);
      expect(wrapper.text().match(/@\{ada\}/g)).toHaveLength(2);
    } finally {
      wrapper.unmount();
    }
  });
});

describe('RichTextView root ref', () => {
  it('stays attached across parse failures and accepts both callback and object refs', async () => {
    const current = ref<HTMLDivElement | null>(null);
    const release = vi.fn();
    const onRoot = vi.fn(() => release);
    const view = ref<{el: HTMLDivElement} | null>(null);
    const broken = ref(false);
    const Host = defineComponent({setup() {
      const value = markdownToEditorStateJSON('Hello');
      return () => h(RichTextView, {value: broken.value ? 'not json' : value,
        errorFallback: 'Unavailable', ref: view, containerRef: broken.value ? onRoot : current});
    }});
    const wrapper = mount(Host, {attachTo: document.body});
    await nextTick();
    expect(current.value).toBe(wrapper.element);
    expect(view.value?.el).toBe(wrapper.element);
    const original = wrapper.element;
    broken.value = true;
    await nextTick();
    expect(wrapper.element).toBe(original);
    expect(current.value).toBeNull();
    expect(onRoot).toHaveBeenCalledWith(original);
    expect(view.value?.el.textContent).toBe('Unavailable');
    wrapper.unmount();
    expect(release).toHaveBeenCalledOnce();
  });
});
