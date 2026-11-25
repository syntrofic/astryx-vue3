// Copyright (c) Meta Platforms, Inc. and affiliates.
import {
  $isRangeSelection,
  FORMAT_TEXT_COMMAND,
  type LexicalEditor,
  type NodeSelection,
  type RangeSelection,
} from 'lexical';
import type {TranslatorFn} from '@syntrofic/core/i18n';
import {$selectedExtensionNodesOnly} from './markdownExtensionNode';

/** The inline formats, in the order a toolbar offers them. */
export const INLINE_FORMAT_ACTIONS = [
  {format: 'bold', icon: 'bold'},
  {format: 'italic', icon: 'italic'},
  {format: 'underline', icon: 'underline'},
  {format: 'strikethrough', icon: 'strikethrough'},
  {format: 'code', icon: 'code'},
] as const;

export type InlineFormat = (typeof INLINE_FORMAT_ACTIONS)[number]['format'];

/** The inline formats' button labels. */
export function inlineFormatLabels(
  t: TranslatorFn,
): Record<InlineFormat, string> {
  // Literal keys, so the catalog gate can verify every one.
  return {
    bold: t('@astryx.richTextEditor.toolbar.bold'),
    italic: t('@astryx.richTextEditor.toolbar.italic'),
    underline: t('@astryx.richTextEditor.toolbar.underline'),
    strikethrough: t('@astryx.richTextEditor.toolbar.strikethrough'),
    code: t('@astryx.richTextEditor.toolbar.inlineCode'),
  };
}

/**
 * The inline formats a range or node selection carries, which their buttons
 * show pressed. A selection of Markdown plugin nodes alone (a range around
 * them, or a node selection from a click) shows their formats. Any other
 * node selection, such as a rule, has none.
 */
export function $inlineFormatsOf(
  selection: RangeSelection | NodeSelection,
): Set<InlineFormat> {
  const formats = new Set<InlineFormat>();
  const nodesOnly = $selectedExtensionNodesOnly(selection);
  for (const {format} of INLINE_FORMAT_ACTIONS) {
    if (
      nodesOnly != null
        ? nodesOnly.every(node => node.hasFormat(format))
        : $isRangeSelection(selection) && selection.hasFormat(format)
    ) {
      formats.add(format);
    }
  }
  return formats;
}

/** Toggles an inline format over the editor's selection. */
export function formatSelection(
  editor: LexicalEditor,
  format: InlineFormat,
): void {
  editor.dispatchCommand(FORMAT_TEXT_COMMAND, format);
}
