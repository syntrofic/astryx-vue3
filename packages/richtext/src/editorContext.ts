// Copyright (c) Meta Platforms, Inc. and affiliates.
import {inject, type InjectionKey} from 'vue';
import type {LexicalEditor} from 'lexical';

export const RichTextEditorContextKey: InjectionKey<LexicalEditor> =
  Symbol.for('@syntrofic/richtext/editor-context/v1');

export function useRichTextEditor(): LexicalEditor {
  const editor = inject(RichTextEditorContextKey, null);
  if (!editor)
    throw new Error(
      'useRichTextEditor requires a RichTextEditor or RichTextView ancestor',
    );
  return editor;
}
