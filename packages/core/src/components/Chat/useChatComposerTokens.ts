// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue port of @astryxdesign/core@0.7.17 useChatComposerTokens.ts.

import {shallowRef, type Ref} from 'vue';
import {ensureCaretInside, insertTextAtCursor, placeCaretAfterRemovedToken} from './chatComposerSelection';
import type {ChatComposerToken} from './chatComposerToken';

export interface TokenPortal {
  id: string;
  span: HTMLSpanElement;
  token: ChatComposerToken;
}

export interface UseChatComposerTokensOptions {
  editableRef: Readonly<Ref<HTMLElement | null>>;
  onEmitChange: () => void;
}

export interface UseChatComposerTokensReturn {
  readonly tokenPortals: TokenPortal[];
  expandToken: (id: string) => void;
  insertToken: (token: ChatComposerToken) => string | undefined;
  handleKeyDown: (event: KeyboardEvent) => boolean;
  handlePaste: (event: ClipboardEvent) => boolean;
  cleanupPortals: () => void;
}

export function useChatComposerTokens({
  editableRef,
  onEmitChange,
}: UseChatComposerTokensOptions): UseChatComposerTokensReturn {
  const tokenPortals = shallowRef<TokenPortal[]>([]);

  function insertToken(token: ChatComposerToken): string | undefined {
    const editable = editableRef.value;
    if (editable == null) {
      return undefined;
    }
    const selection = ensureCaretInside(editable);
    if (!selection || selection.rangeCount === 0) {
      return undefined;
    }
    const range = selection.getRangeAt(0);
    const span = editable.ownerDocument.createElement('span');
    const id = `token-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    span.setAttribute('data-astryx-token', '');
    span.setAttribute('data-astryx-token-value', token.value);
    span.setAttribute('data-astryx-token-id', id);
    span.contentEditable = 'false';
    span.style.display = 'inline-flex';
    span.style.alignItems = 'center';
    span.style.height = '1lh';
    span.style.verticalAlign = 'top';

    range.deleteContents();
    range.insertNode(span);

    const space = editable.ownerDocument.createTextNode('\u00A0');
    span.after(space);

    const newRange = editable.ownerDocument.createRange();
    newRange.setStart(space, space.length);
    newRange.collapse(true);
    selection.removeAllRanges();
    selection.addRange(newRange);

    tokenPortals.value = [...tokenPortals.value, {id, span, token}];
    return id;
  }

  function expandToken(id: string): void {
    const editable = editableRef.value;
    const portal = tokenPortals.value.find(entry => entry.id === id);
    if (editable == null || portal == null) {
      return;
    }
    const {span} = portal;
    const value = span.getAttribute('data-astryx-token-value') ?? '';
    const textNode = editable.ownerDocument.createTextNode(value);
    const next = span.nextSibling;
    if (next?.nodeType === Node.TEXT_NODE && next.textContent === '\u00A0') {
      next.remove();
    }
    span.replaceWith(textNode);
    const selection = editable.ownerDocument.getSelection();
    if (selection) {
      const range = editable.ownerDocument.createRange();
      range.setStart(textNode, textNode.length);
      range.collapse(true);
      selection.removeAllRanges();
      selection.addRange(range);
    }
    tokenPortals.value = tokenPortals.value.filter(entry => entry.id !== id);
    onEmitChange();
  }

  function cleanupPortals(): void {
    const editable = editableRef.value;
    if (editable == null) {
      return;
    }
    tokenPortals.value = tokenPortals.value.filter(entry => editable.contains(entry.span));
  }

  function handleKeyDown(event: KeyboardEvent): boolean {
    const editable = editableRef.value;
    if (editable == null) return false;
    if (event.key !== 'Backspace') {
      return false;
    }
    const selection = editable.ownerDocument.getSelection();
    if (!selection || !selection.isCollapsed || selection.rangeCount === 0) {
      return false;
    }
    const range = selection.getRangeAt(0);
    const {startContainer, startOffset} = range;
    if (!editable.contains(startContainer)) return false;
    if (
      startContainer.nodeType === Node.TEXT_NODE &&
      startOffset === 0 &&
      startContainer.previousSibling instanceof HTMLElement &&
      startContainer.previousSibling.hasAttribute('data-astryx-token')
    ) {
      return false;
    }
    if (
      startContainer.nodeType === Node.TEXT_NODE &&
      startContainer.textContent === '\u00A0' &&
      startOffset <= 1 &&
      startContainer.previousSibling instanceof HTMLElement &&
      startContainer.previousSibling.hasAttribute('data-astryx-token')
    ) {
      event.preventDefault();
      const tokenSpan = startContainer.previousSibling;
      const before = tokenSpan.previousSibling;
      const after = startContainer.nextSibling;
      const parent = startContainer.parentNode;
      if (parent) {
        parent.removeChild(startContainer);
        parent.removeChild(tokenSpan);
        if (parent instanceof HTMLElement) {
          placeCaretAfterRemovedToken(parent, before, after);
        }
      }
      onEmitChange();
      return true;
    }
    return false;
  }

  function handlePaste(event: ClipboardEvent): boolean {
    const editable = editableRef.value;
    const clipboard = event.clipboardData;
    if (editable == null || clipboard == null) return false;
    const selection = ensureCaretInside(editable);
    if (selection == null || selection.rangeCount === 0) return false;
    const node = selection.getRangeAt(0).startContainer;
    const element = node.nodeType === Node.ELEMENT_NODE ? node as Element : node.parentElement;
    const token = element?.closest('[data-astryx-token]');
    if (token == null || !editable.contains(token)) return false;
    event.preventDefault();
    const space = token.nextSibling;
    const after = editable.ownerDocument.createRange();
    if (space?.nodeType === Node.TEXT_NODE) {
      after.setStart(space, space.textContent?.length ?? 0);
    } else {
      after.setStartAfter(token);
    }
    after.collapse(true);
    selection.removeAllRanges();
    selection.addRange(after);
    insertTextAtCursor(editable, clipboard.getData('text/plain'));
    onEmitChange();
    return true;
  }

  return {
    get tokenPortals() { return tokenPortals.value; },
    expandToken,
    insertToken,
    handleKeyDown,
    handlePaste,
    cleanupPortals,
  };
}
