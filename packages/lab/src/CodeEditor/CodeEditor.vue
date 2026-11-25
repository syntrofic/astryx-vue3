<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Lab CodeEditor v0.7.17 (MIT).
import {computed, ref, useId, useTemplateRef, watch} from 'vue';
import {applyHighlightRangesFlat, ensureHighlightStyles, SYNC_TOKENIZE_THRESHOLD, tokenize, tokenizeAsync} from '@syntrofic/core/CodeBlock';
import {themeProps, toStyle} from '@syntrofic/core/utils';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import type {CodeEditorProps} from './CodeEditor.types';

const props = withDefaults(defineProps<CodeEditorProps>(), {
  language: 'plaintext',
  size: 'md',
  escapeHint: 'Press Escape then Tab to move focus out of the editor.',
});
const emit = defineEmits<{change: [value: string]; 'update:value': [value: string]}>();
const el = useTemplateRef<HTMLDivElement>('root');
const editor = useTemplateRef<HTMLElement>('editor');
defineExpose({el});

const focused = ref(false);
const composing = ref(false);
let tabMovesFocus = false;
const hintId = useId();
const lineCount = computed(() => props.value.split('\n').length);
const maxHeight = computed(() => {
  const value = props.maxHeight;
  return value && typeof value === 'number' ? `${value}px` : value;
});

const autoClose: Readonly<Partial<Record<string, string>>> = {
  '(': ')', '[': ']', '{': '}', '"': '"', "'": "'", '`': '`',
};
const modifiers = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock']);

watch([editor, () => props.value, () => props.language, () => props.tokenizer, composing], ([node, value, language, customTokenizer, inComposition], _previous, onCleanup) => {
  if (!node || inComposition) return;
  if (node.textContent !== value) node.textContent = value;
  ensureHighlightStyles();
  const win = node.ownerDocument.defaultView;
  if (!win || !win.CSS || !('highlights' in win.CSS) || typeof win.Highlight === 'undefined') return;

  if (value.length < SYNC_TOKENIZE_THRESHOLD) {
    const tokens = (customTokenizer ?? tokenize)(value, language);
    if (tokens.length) onCleanup(applyHighlightRangesFlat(node, tokens));
    return;
  }

  const controller = new AbortController();
  let release: (() => void) | undefined;
  onCleanup(() => {
    controller.abort();
    release?.();
  });
  void tokenizeAsync(value, language, controller.signal).then(tokens => {
    if (!controller.signal.aborted && tokens.length && node.textContent === value) {
      release = applyHighlightRangesFlat(node, tokens);
    }
  });
}, {flush: 'post'});

function notifyInput() {
  if (!editor.value || composing.value) return;
  const value = editor.value.textContent ?? '';
  emit('update:value', value);
  emit('change', value);
}

function cursorOffset(node: HTMLElement, range: Range): number {
  const before = range.cloneRange();
  before.selectNodeContents(node);
  before.setEnd(range.startContainer, range.startOffset);
  return before.toString().length;
}

function placeCaret(node: HTMLElement, selection: Selection, offset: number) {
  const doc = node.ownerDocument;
  const range = doc.createRange();
  const text = doc.createTreeWalker(node, 4 /* NodeFilter.SHOW_TEXT */);
  for (let child = text.nextNode(); child; child = text.nextNode()) {
    const length = child.textContent?.length ?? 0;
    if (offset <= length) {
      range.setStart(child, offset);
      range.collapse(true);
      selection.removeAllRanges();
      selection.addRange(range);
      return;
    }
    offset -= length;
  }
  range.selectNodeContents(node);
  range.collapse(false);
  selection.removeAllRanges();
  selection.addRange(range);
}

function insert(range: Range, selection: Selection, doc: Document, content: string, caret = content.length) {
  const text = doc.createTextNode(content);
  range.deleteContents();
  range.insertNode(text);
  range.setStart(text, caret);
  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);
  notifyInput();
}

function outdent(node: HTMLElement, range: Range, selection: Selection) {
  const value = node.textContent ?? '';
  const offset = cursorOffset(node, range);
  const start = value.lastIndexOf('\n', offset - 1) + 1;
  const count = value.slice(start).match(/^ {1,2}/)?.[0].length ?? 0;
  if (!count) return;
  node.textContent = value.slice(0, start) + value.slice(start + count);
  placeCaret(node, selection, offset - Math.min(count, offset - start));
  notifyInput();
}

function handleKey(event: KeyboardEvent) {
  if (props.isReadOnly || composing.value || event.isComposing || event.defaultPrevented) return;
  const key = event.key;
  if (key === 'Escape') {
    tabMovesFocus = true;
    return;
  }
  if (key === 'Tab' && tabMovesFocus) {
    tabMovesFocus = false;
    return;
  }
  if (!modifiers.has(key)) tabMovesFocus = false;
  const close = autoClose[key];
  if (key !== 'Tab' && key !== 'Enter' && !close) return;

  const node = editor.value;
  if (!node) return;
  const doc = node.ownerDocument;
  const selection = doc.getSelection();
  if (key === 'Tab' || key === 'Enter') event.preventDefault();
  if (!selection?.rangeCount) return;
  const range = selection.getRangeAt(0);
  if (!node.contains(range.commonAncestorContainer)) return;

  if (key === 'Tab') {
    if (event.shiftKey) outdent(node, range, selection);
    else insert(range, selection, doc, '  ');
  } else if (key === 'Enter') {
    const before = (node.textContent ?? '').slice(0, cursorOffset(node, range));
    const indentation = before.slice(before.lastIndexOf('\n') + 1).match(/^\s*/)?.[0] ?? '';
    insert(range, selection, doc, '\n' + indentation);
  } else if (close && range.collapsed) {
    event.preventDefault();
    insert(range, selection, doc, key + close, 1);
  }
}

function endComposition() {
  composing.value = false;
  notifyInput();
}

function blur() {
  focused.value = false;
  tabMovesFocus = false;
}
</script>

<template>
  <div ref="root" v-bind="themeProps('codeeditor', {language, size})"
    :class="[className, {'astryx-codeeditor--focused': focused}]" :style="[toStyle(xstyle), props.style]">
    <div dir="ltr" class="astryx-codeeditor__scroll" :style="maxHeight ? {maxHeight} : undefined">
      <div v-if="hasLineNumbers" class="astryx-codeeditor__gutter" aria-hidden="true">
        <div v-for="line in lineCount" :key="line">{{ line }}</div>
      </div>
      <div class="astryx-codeeditor__body">
        <div v-if="placeholder && value === ''" dir="auto" class="astryx-codeeditor__placeholder">{{ placeholder }}</div>
        <code ref="editor" class="astryx-codeeditor__editor" :contenteditable="isReadOnly ? false : 'plaintext-only'"
          tabindex="0" role="textbox" aria-multiline="true" :aria-label="label" :aria-readonly="isReadOnly"
          :aria-describedby="isReadOnly ? undefined : hintId" spellcheck="false"
          @input="notifyInput" @keydown="handleKey" @focus="focused = true" @blur="blur"
          @compositionstart="composing = true" @compositionend="endComposition" />
        <VisuallyHidden v-if="!isReadOnly" :id="hintId">{{ escapeHint }}</VisuallyHidden>
      </div>
    </div>
  </div>
</template>

<style>
@layer astryx-base {
  .astryx-codeeditor {
    position: relative;
    display: flex;
    overflow: hidden;
    border: var(--border-width) solid var(--color-border);
    border-radius: var(--radius-element);
    background: var(--color-background-muted);
    --_astryx-codeeditor-font-size: var(--font-size-base);
  }
  .astryx-codeeditor[data-size='sm'] { --_astryx-codeeditor-font-size: var(--font-size-sm); }
  .astryx-codeeditor--focused { border-color: var(--color-accent); box-shadow: 0 0 0 1px var(--color-accent); }
  .astryx-codeeditor__scroll { display: flex; flex: 1; overflow: auto; }
  .astryx-codeeditor__gutter, .astryx-codeeditor__editor, .astryx-codeeditor__placeholder {
    font-family: var(--font-family-code);
    line-height: var(--text-code-leading);
    font-size: var(--_astryx-codeeditor-font-size);
  }
  .astryx-codeeditor__gutter {
    flex-shrink: 0;
    padding: var(--spacing-3) var(--spacing-3) var(--spacing-3) var(--spacing-4);
    border-inline-end: var(--border-width) solid var(--color-border);
    color: var(--color-text-disabled);
    text-align: end;
    user-select: none;
  }
  .astryx-codeeditor__body { position: relative; flex: 1; }
  .astryx-codeeditor__editor {
    display: block;
    min-height: 3em;
    padding: var(--spacing-3) var(--spacing-4);
    margin: 0;
    outline: none;
    color: var(--color-text-primary);
    caret-color: var(--color-text-primary);
    tab-size: 2;
    white-space: pre;
    word-break: normal;
    overflow-wrap: normal;
  }
  .astryx-codeeditor__placeholder {
    position: absolute;
    top: var(--spacing-3);
    left: var(--spacing-4);
    color: var(--color-text-disabled);
    pointer-events: none;
    user-select: none;
  }
}
</style>
