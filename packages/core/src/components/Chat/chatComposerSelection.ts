// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/chatComposerSelection.ts

/**
 * @file chatComposerSelection.ts
 * @output selection helpers used by the chat composer
 * @position Chat 内部工具：contentEditable 的 Selection/Range 辅助（逐行移植）。
 */

export function getSelectionRangeInside(editable: HTMLElement): Range | null {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) {
    return null;
  }
  const range = selection.getRangeAt(0);
  if (
    !editable.contains(range.startContainer) ||
    !editable.contains(range.endContainer)
  ) {
    return null;
  }
  return range.cloneRange();
}

export function restoreSelectionRange(range: Range): void {
  const selection = window.getSelection();
  if (!selection) {
    return;
  }
  selection.removeAllRanges();
  selection.addRange(range);
}

export function landInsideTrailingTextNode(editable: HTMLElement, range: Range): void {
  if (range.startContainer !== editable) {
    return;
  }
  const offset = range.startOffset;
  const childBefore = offset > 0 ? editable.childNodes[offset - 1] : null;
  if (childBefore && childBefore.nodeType === Node.TEXT_NODE) {
    const textNode = childBefore as Text;
    range.setStart(textNode, textNode.nodeValue?.length ?? 0);
    range.collapse(true);
    return;
  }
  if (childBefore && childBefore.nodeType === Node.ELEMENT_NODE) {
    const el = childBefore as HTMLElement;
    if (el.isContentEditable) {
      let current: Node = el;
      while (current.lastChild) {
        current = current.lastChild;
        if (current.nodeType === Node.TEXT_NODE) {
          const textNode = current as Text;
          range.setStart(textNode, textNode.nodeValue?.length ?? 0);
          range.collapse(true);
          return;
        }
      }
    }
  }
}

export function placeCaretAfterNode(editable: HTMLElement, node: Node | null): void {
  const selection = window.getSelection();
  if (!selection) {
    return;
  }
  const range = document.createRange();
  if (node) {
    range.setStartAfter(node);
  } else {
    range.setStart(editable, 0);
  }
  range.collapse(true);
  landInsideTrailingTextNode(editable, range);
  selection.removeAllRanges();
  selection.addRange(range);
}

function endsLine(node: Node | null): boolean {
  let current = node;
  while (
    current != null &&
    current.nodeType === Node.TEXT_NODE &&
    current.textContent === ''
  ) {
    current = current.previousSibling;
  }
  if (current == null) {
    return false;
  }
  if (current.nodeName === 'BR') {
    return true;
  }
  return (
    current.nodeType === Node.TEXT_NODE &&
    (current.textContent ?? '').endsWith('\n')
  );
}

function hasContentFrom(node: Node | null): boolean {
  for (let current = node; current != null; current = current.nextSibling) {
    if (current.nodeType !== Node.TEXT_NODE || current.textContent !== '') {
      return true;
    }
  }
  return false;
}

export function placeCaretAfterRemovedToken(
  editable: HTMLElement,
  before: Node | null,
  after: Node | null,
): void {
  if (!hasContentFrom(after) && endsLine(before)) {
    const selection = window.getSelection();
    if (!selection) {
      return;
    }
    const text = document.createTextNode('');
    editable.append(text, document.createElement('br'));
    const range = document.createRange();
    range.setStart(text, 0);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
    return;
  }
  placeCaretAfterNode(editable, before);
}

export function placeCaretAtEnd(editable: HTMLElement): boolean {
  const selection = window.getSelection();
  if (!selection) {
    return false;
  }
  const range = document.createRange();
  range.selectNodeContents(editable);
  range.collapse(false);
  landInsideTrailingTextNode(editable, range);
  selection.removeAllRanges();
  selection.addRange(range);
  return true;
}

export function ensureCaretInside(editable: HTMLElement): Selection | null {
  const selection = window.getSelection();
  if (!selection) {
    return null;
  }
  if (selection.rangeCount > 0) {
    const existing = selection.getRangeAt(0);
    if (editable.contains(existing.startContainer)) {
      return selection;
    }
  }
  const range = document.createRange();
  range.selectNodeContents(editable);
  range.collapse(false);
  landInsideTrailingTextNode(editable, range);
  selection.removeAllRanges();
  selection.addRange(range);
  return selection;
}

export function isSelectionAtStart(editable: HTMLElement): boolean {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) {
    return false;
  }
  const range = selection.getRangeAt(0);
  return isBoundaryAtEdge(editable, range.startContainer, range.startOffset, 'start');
}

export function isSelectionAtEnd(editable: HTMLElement): boolean {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) {
    return false;
  }
  const range = selection.getRangeAt(0);
  return isBoundaryAtEdge(editable, range.endContainer, range.endOffset, 'end');
}

function isBoundaryAtEdge(
  editable: HTMLElement,
  container: Node,
  offset: number,
  edge: 'start' | 'end',
): boolean {
  if (!editable.contains(container) || !isAtNodeEdge(container, offset, edge)) {
    return false;
  }
  for (let node: Node | null = container; node && node !== editable; ) {
    if (hasContentSibling(node, edge)) {
      return false;
    }
    node = node.parentNode;
  }
  return true;
}

function isAtNodeEdge(node: Node, offset: number, edge: 'start' | 'end'): boolean {
  if (node.nodeType === Node.TEXT_NODE || node.nodeType === Node.CDATA_SECTION_NODE) {
    return edge === 'start' ? offset === 0 : offset === (node.nodeValue?.length ?? 0);
  }
  return edge === 'start' ? offset === 0 : offset === node.childNodes.length;
}

function hasContentSibling(node: Node, edge: 'start' | 'end'): boolean {
  for (
    let sibling = edge === 'start' ? node.previousSibling : node.nextSibling;
    sibling;
    sibling = edge === 'start' ? sibling.previousSibling : sibling.nextSibling
  ) {
    if (
      sibling.nodeType === Node.ELEMENT_NODE ||
      (sibling.nodeType === Node.TEXT_NODE && sibling.nodeValue !== '')
    ) {
      return true;
    }
  }
  return false;
}

export function insertTextAtCursor(editable: HTMLElement, text: string): boolean {
  const selection = ensureCaretInside(editable);
  if (!selection || selection.rangeCount === 0) {
    return false;
  }
  const range = selection.getRangeAt(0);
  range.deleteContents();
  const textNode = document.createTextNode(text);
  range.insertNode(textNode);
  range.setStart(textNode, text.length);
  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);
  return true;
}

/** Select all text in a contentEditable element. */
export function selectAll(el: HTMLElement): void {
  const selection = window.getSelection();
  if (!selection) {
    return;
  }
  const range = document.createRange();
  range.selectNodeContents(el);
  selection.removeAllRanges();
  selection.addRange(range);
}
