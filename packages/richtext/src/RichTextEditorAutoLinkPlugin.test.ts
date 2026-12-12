// Copyright (c) Meta Platforms, Inc. and affiliates.

import {afterAll, beforeAll, describe, expect, it, vi} from 'vitest';
import {defineComponent, h, nextTick, ref} from 'vue';
import {mount} from '@vue/test-utils';
import {$isCodeNode, type CodeNode} from '@lexical/code';
import {$isAutoLinkNode, createLinkMatcherWithRegExp} from '@lexical/link';
import {
  $getRoot,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  type LexicalEditor,
  type LexicalNode,
} from 'lexical';
import {RichTextEditor, type RichTextEditorRef} from './index';
import {RichTextEditorAutoLinkPlugin} from './index';
import {
  DEFAULT_LINK_MATCHERS,
  NEW_TAB_LINK_ATTRIBUTES,
} from './RichTextEditorAutoLinkPlugin';
import {markdownToEditorStateJSON} from './markdownSerializers';

beforeAll(() => {
  if (typeof ClipboardEvent === 'undefined') {
    vi.stubGlobal('ClipboardEvent', class ClipboardEvent extends Event {});
  }
  if (typeof DragEvent === 'undefined') {
    vi.stubGlobal('DragEvent', class DragEvent extends Event {});
  }
});

afterAll(() => {
  vi.unstubAllGlobals();
});

async function mountEditor(
  document: string,
  pluginProps: Record<string, unknown> = {},
): Promise<{editor: LexicalEditor; unmount: () => void}> {
  const exposed = ref<RichTextEditorRef | null>(null);
  const Host = defineComponent({
    setup() {
      return () => h(
        RichTextEditor,
        {
          ref: exposed,
          label: 'Notes',
          defaultValue: markdownToEditorStateJSON(document),
        },
        {plugins: () => h(RichTextEditorAutoLinkPlugin, pluginProps)},
      );
    },
  });
  const wrapper = mount(Host, {attachTo: window.document.body});
  await nextTick();
  await nextTick();
  const editor = exposed.value?.getEditor();
  if (!editor) {
    throw new Error('The editor did not expose its Lexical editor');
  }
  return {editor, unmount: () => wrapper.unmount()};
}

function $codeBlock(): CodeNode {
  const code = $getRoot().getChildren().find($isCodeNode);
  if (code == null) {
    throw new Error('The editor holds no code block');
  }
  return code;
}

function $autoLinks(node: LexicalNode): number {
  if ($isAutoLinkNode(node)) {
    return 1;
  }
  return $isElementNode(node)
    ? node.getChildren().reduce((sum, child) => sum + $autoLinks(child), 0)
    : 0;
}

function transform(editor: LexicalEditor) {
  editor.update(() => undefined, {discrete: true});
}

describe('DEFAULT_LINK_MATCHERS', () => {
  it('matches URLs with sanitized hrefs and new-tab attributes', () => {
    const match = DEFAULT_LINK_MATCHERS[0]!('See www.example.com/docs today');
    expect(match).toMatchObject({
      index: 4,
      length: 'www.example.com/docs'.length,
      text: 'www.example.com/docs',
      url: 'https://www.example.com/docs',
      attributes: NEW_TAB_LINK_ATTRIBUTES,
    });
  });

  it('matches emails as mailto links with new-tab attributes', () => {
    const match = DEFAULT_LINK_MATCHERS[1]!('Write to team@example.com, please');
    expect(match).toMatchObject({
      index: 9,
      length: 'team@example.com'.length,
      text: 'team@example.com',
      url: 'mailto:team@example.com',
      attributes: NEW_TAB_LINK_ATTRIBUTES,
    });
  });
});

describe('RichTextEditorAutoLinkPlugin', () => {
  it.each([
    ['/tickets/T123', true], ['#T123', true], ['https://example.com/T123', true],
    ['mailto:tickets@example.com', true], ['tel:123', true],
    ['data:text/plain,ticket', false], ['file:///ticket', false], ['custom:T123', false],
  ] as const)('checks the destination from a custom matcher (%s)', async (url, valid) => {
    const onChange = vi.fn();
    const matcher = createLinkMatcherWithRegExp(/\bT123\b/, () => url);
    const {editor, unmount} = await mountEditor('See T123 and www.example.com today.\n', {matchers: [matcher], onChange});
    try {
      transform(editor);
      expect(editor.read(() => $autoLinks($getRoot()))).toBe(valid ? 1 : 0);
      if (valid) expect(onChange).toHaveBeenCalledWith(url, null);
      else expect(onChange).not.toHaveBeenCalled();
      expect(editor.read(() => $getRoot().getTextContent())).toContain('T123 and www.example.com');
    } finally {
      unmount();
    }
  });

  it('leaves a URL in an imported fence as code', async () => {
    const {editor, unmount} = await mountEditor(
      '```sh\ncurl https://example.com/api\n```\n',
    );
    transform(editor);
    expect(editor.read(() => $autoLinks($codeBlock()))).toBe(0);
    expect(editor.read(() => $codeBlock().getTextContent())).toBe(
      'curl https://example.com/api',
    );
    unmount();
  });

  it('leaves a URL typed into a code block as code', async () => {
    const {editor, unmount} = await mountEditor('```ts\nconst x = 1;\n\n```\n');
    editor.update(
      () => {
        $codeBlock().selectEnd();
        const selection = $getSelection();
        if ($isRangeSelection(selection)) {
          selection.insertText('// see https://example.com ');
        }
      },
      {discrete: true},
    );
    expect(editor.read(() => $codeBlock().getTextContent())).toBe(
      'const x = 1;\n// see https://example.com ',
    );
    expect(editor.read(() => $autoLinks($codeBlock()))).toBe(0);
    unmount();
  });

  it('links a URL in ordinary text and reports the creation', async () => {
    const onChange = vi.fn();
    const {editor, unmount} = await mountEditor(
      'See www.example.com today.\n',
      {onChange},
    );
    transform(editor);
    expect(editor.read(() => $autoLinks($getRoot()))).toBe(1);
    expect(onChange).toHaveBeenCalledWith('https://www.example.com/', null);
    unmount();
  });
});
