// Copyright (c) Meta Platforms, Inc. and affiliates.
import {
  buildEditorFromExtensions,
  HorizontalRuleExtension,
  registerTabIndentation,
} from '@lexical/extension';
import {createEmptyHistoryState, registerHistory} from '@lexical/history';
import {$generateHtmlFromNodes} from '@lexical/html';
import {LinkExtension} from '@lexical/link';
import {registerList} from '@lexical/list';
import {registerMarkdownShortcuts} from '@lexical/markdown';
import {registerRichText} from '@lexical/rich-text';
import {TableExtension} from '@lexical/table';
import {
  $createParagraphNode,
  $getRoot,
  configExtension,
  defineExtension,
  HISTORY_MERGE_TAG,
  mergeRegister,
  type LexicalEditor,
} from 'lexical';
import type {
  RichTextEditorOptions,
  RichTextEditorRef,
} from '../RichTextEditor.types';
import {DEFAULT_NODES} from '../editorNodes';
import {sharedEditorTheme} from '../editorTheme';
import {$exportMarkdownKeepingSource} from '../markdownSource';
import {DEFAULT_TRANSFORMERS} from '../markdownTable';
import {TextSemanticsExtension} from '../textSemantics';
import {registerBlockDirection} from './blockDirection';
import {registerCodeBackspace} from './editorCodeBackspace';
import {registerCodePaste} from './editorCodePaste';
import {registerCodeTab} from './editorCodeTab';
import {registerTabFocusEscape} from './editorFocusAndLinks';
import {registerImageSourceCaret} from './editorImageSourceCaret';
import {registerListItemShortcuts} from './editorListItemShortcuts';
import {registerSelectAllScope} from './editorSelectAllScope';
import {registerTablePaste} from './editorTablePaste';
import {registerTableColumnFloors} from './viewTableRegions';

export function createRichTextEditor(
  props: RichTextEditorOptions,
  editable: boolean,
) {
  return buildEditorFromExtensions(
    defineExtension({
      name: '@astryxdesign/richtext/RichTextEditor',
      namespace: props.namespace,
      theme: sharedEditorTheme(),
      editable,
      nodes: [...DEFAULT_NODES, ...(props.nodes ?? [])],
      dependencies: [
        HorizontalRuleExtension,
        TextSemanticsExtension,
        LinkExtension,
        configExtension(TableExtension, {
          hasCellMerge: false,
          hasCellBackgroundColor: false,
          hasTabHandler: false,
          hasHorizontalScroll: true,
        }),
      ],
      $initialEditorState: props.defaultValue ?? undefined,
      onError(error) {
        throw error;
      },
    }),
  );
}

export function registerEditorBehavior(
  editor: LexicalEditor,
  props: RichTextEditorOptions,
) {
  return mergeRegister(
    registerRichText(editor),
    registerHistory(editor, createEmptyHistoryState(), 300),
    registerList(editor),
    registerTableColumnFloors(editor),
    registerTablePaste(editor),
    registerBlockDirection(editor),
    registerCodeBackspace(editor),
    registerCodePaste(editor),
    registerCodeTab(editor),
    registerTabIndentation(editor),
    registerTabFocusEscape(editor),
    registerSelectAllScope(editor),
    registerImageSourceCaret(editor),
    editor.registerUpdateListener(
      ({editorState, prevEditorState, dirtyElements, dirtyLeaves, tags}) => {
        if (dirtyElements.size === 0 && dirtyLeaves.size === 0) return;
        if (tags.has(HISTORY_MERGE_TAG) || prevEditorState.isEmpty()) return;
        props.onChange?.(editorState, editor);
      },
    ),
  );
}

export function installMarkdownShortcuts(
  editor: LexicalEditor,
  props: RichTextEditorOptions,
) {
  const transformers = props.transformers ?? DEFAULT_TRANSFORMERS;
  return mergeRegister(
    registerMarkdownShortcuts(editor, [...transformers]),
    registerListItemShortcuts(editor, transformers),
  );
}

export function createEditorHandle(
  editor: LexicalEditor,
  props: RichTextEditorOptions,
  editable: () => boolean,
): RichTextEditorRef {
  return {
    focus: () => {
      if (editable()) editor.focus();
    },
    clear: () => {
      if (!editable()) return;
      // Parse a new state so the reset starts with no old selection or node metadata.
      const state = editor.parseEditorState(
        '{"root":{"children":[],"direction":null,"format":"","indent":0,"type":"root","version":1}}',
        () => {
          $getRoot().append($createParagraphNode());
        },
      );
      editor.setEditorState(state);
    },
    getEditorState: () => editor.getEditorState(),
    getMarkdown: () =>
      editor
        .getEditorState()
        .read(() =>
          $exportMarkdownKeepingSource([
            ...(props.transformers ?? DEFAULT_TRANSFORMERS),
          ]),
        ),
    getHTML: () =>
      editor
        .getEditorState()
        .read(() => $generateHtmlFromNodes(editor, null), {editor}),
    getEditor: () => editor,
  };
}
