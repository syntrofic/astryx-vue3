// Copyright (c) Meta Platforms, Inc. and affiliates.
import {
  $createNodeSelection,
  $getNodeByKey,
  $getSelection,
  $isRangeSelection,
  $setSelection,
  CLICK_COMMAND,
  COMMAND_PRIORITY_LOW,
  FORMAT_TEXT_COMMAND,
  mergeRegister,
  TEXT_TYPE_TO_FORMAT,
  type LexicalEditor,
  type TextFormatType,
} from 'lexical';
import {
  $firstSelectedText,
  $isRichTextExtensionNode,
} from '../markdownExtensionNode';

const formats = new Set<TextFormatType>(['bold', 'italic', 'strikethrough']);

export function registerExtensionSelection(
  editor: LexicalEditor,
  enabled: () => boolean,
) {
  const selectedClass = 'astryx-richtext__hr-selected';
  const markSelection = () => {
    editor.getEditorState().read(() => {
      for (const key of Object.keys(editor.getDecorators())) {
        const node = $getNodeByKey(key);
        if ($isRichTextExtensionNode(node)) {
          editor
            .getElementByKey(key)
            ?.classList.toggle(selectedClass, node.isSelected());
        }
      }
    });
  };
  return mergeRegister(
    editor.registerUpdateListener(markSelection),
    editor.registerCommand(
      CLICK_COMMAND,
      (event) => {
        if (!enabled() || !editor.isEditable()) return false;
        const target = event.target as Node | null;
        if (!target || typeof target.nodeType !== 'number') return false;
        for (const key of Object.keys(editor.getDecorators())) {
          if (
            !$isRichTextExtensionNode($getNodeByKey(key)) ||
            !editor.getElementByKey(key)?.contains(target)
          )
            continue;
          const selection = $createNodeSelection();
          selection.add(key);
          $setSelection(selection);
          return true;
        }
        return false;
      },
      COMMAND_PRIORITY_LOW,
    ),
    editor.registerCommand(
      FORMAT_TEXT_COMMAND,
      (format) => {
        const selection = $getSelection();
        if (!enabled() || !formats.has(format) || !selection) return false;
        const nodes = selection
          .getNodes()
          .filter($isRichTextExtensionNode)
          .filter((node) => node.isInline());
        if (nodes.length === 0) return false;
        const first = $isRangeSelection(selection)
          ? $firstSelectedText(selection)
          : null;
        const toggleOn = first
          ? (first.getFormatFlags(format, null) &
              TEXT_TYPE_TO_FORMAT[format]!) !==
            0
          : !nodes.every((node) => node.hasFormat(format));
        if ($isRangeSelection(selection)) selection.formatText(format);
        for (const node of nodes) node.setFormatFlag(format, toggleOn);
        return true;
      },
      COMMAND_PRIORITY_LOW,
    ),
  );
}
