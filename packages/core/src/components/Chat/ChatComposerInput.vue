<template>
  <div
    ref="rootEl"
    v-bind="rootProps"
    :class="[
      {'astryx-chat-composer-input--disabled': isDisabled},
      props.className,
    ]"
    :style="[toStyle(props.xstyle), props.style, attrs.style as string | undefined]">
    <div v-if="isEmpty" aria-hidden="true" class="astryx-chat-composer-input__placeholder">
      {{ placeholder }}
    </div>
    <div
      ref="editableEl"
      class="astryx-chat-composer-input__editable"
      :aria-label="label"
      :aria-describedby="describedBy"
      :tabindex="0"
      :contenteditable="!isDisabled"
      :enterkeyhint="enterKeyHint"
      :role="editorAria.role"
      :aria-multiline="editorAria['aria-multiline']"
      :aria-expanded="editorAria['aria-expanded']"
      :aria-haspopup="editorAria['aria-haspopup']"
      :aria-controls="editorAria['aria-controls']"
      :aria-activedescendant="editorAria['aria-activedescendant']"
      :aria-disabled="isDisabled || undefined"
      :style="{maxHeight: `${maxHeight}px`}"
      @input="handleInput"
      @click="handleEditorClick"
      @keydown="handleKeyDown"
      @paste="handlePaste"
      @dragover="handleDragOver"
      @drop="handleDrop" />
    <TriggerMenu />
    <Teleport v-for="portal in tokenPortals" :key="portal.id" :to="portal.span">
      <ChatPastedTextToken
        v-if="isLongPastedText(portal.token)"
        :text="portal.token.value"
        :on-expand="() => handle.expandToken(portal.id)" />
      <ChatTokenNode v-else :token="portal.token" />
    </Teleport>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatComposerInput.tsx（1007 行）

/**
 * @file ChatComposerInput.vue
 * @input props: value / onChange / placeholder / maxRows / triggers / debounceMs /
 *   hasHistory / label / isDisabled / onPaste / pasteAsToken / onFiles /
 *   onSubmit / onKeyDown / enterKeyHint / xstyle / className / style
 * @output contentEditable 富输入：受控值同步、Enter 提交（IME 保护）、历史回放、
 *   粘贴/拖放文件、长粘贴转 token chip、token 内联渲染与展开。
 *   稳定类 `.astryx-chat-composer-input`。
 * @position ChatComposer 的默认输入；从 ChatComposerContext 读 value / placeholder /
 *   isDisabled / onSubmit，并在 composer 的 inputControlRef 注册 focus 控制。
 *
 * 关键行为（逐条照抄官方）：
 * - `serialize()` 把 DOM 文本 + token 值还原成提交字符串（`<br>` → `\n`），
 *   纯空白视为空串；token / dictation 中间文本存在时不算空；
 * - 受控值回灌时跳过「自己刚 emit 的那次 echo」，避免 caret 跳到 0；
 * - Enter 提交不发生在 IME 组合中；提交后清空 DOM 并 emit 空串；
 * - ArrowUp/ArrowDown 只在文本首/尾回放历史，回放内容全选；
 * - 粘贴优先级：token 边界 → 文件 → 调用方 onPaste → pasteAsToken → 纯文本；
 * - 禁用时丢弃调用方 `on*`（保留 focus/blur），Enter/Space 被 preventDefault；
 * - editor aria：无 triggers 时 `role="textbox" aria-multiline="true"`；
 *   有 triggers 时 `role="combobox" aria-expanded="false" aria-haspopup="listbox"`。
 *
 * 未移植（docs/parity/Chat.md 登记，TEMP-PENDING）：
 * - `handleRef` 与 Vue 模板引用均提供编辑操作。
 */

import {computed, onBeforeUnmount, onMounted, ref, useAttrs, watch} from 'vue';
import {themeProps, toStyle} from '../../utils';
import {isImeKeyEvent, useMobileKeyboard} from '../../composables';
import {useImperativeHandle} from '../../composables/useMergedRefs';
import {mergeRootProps, withholdCallerHandlers} from './chatInternals';
import ChatPastedTextToken from './ChatPastedTextToken.vue';
import {ChatTokenNode} from './ChatTokenNode';
import {focusInKeyboardSurface, useChatComposerContext, useKeyboardSurface} from './ChatContext';
import {useChatComposerTokens} from './useChatComposerTokens';
import {
  ensureCaretInside,
  getSelectionRangeInside,
  insertTextAtCursor,
  isSelectionAtEnd,
  isSelectionAtStart,
  placeCaretAtEnd,
  restoreSelectionRange,
  selectAll,
} from './chatComposerSelection';
import {formatPastedTextLabel, useChatTranslate} from './i18n';
import {useTriggerMenu} from './useTriggerMenu';
import type {
  ChatComposerInputHandle,
  ChatComposerInputProps,
  PasteAsTokenEventHandler,
} from './ChatComposerInput.types';
import type {ChatComposerToken} from './chatComposerToken';

const translate = useChatTranslate();

defineOptions({name: 'AstryxChatComposerInput', inheritAttrs: false});

const props = withDefaults(defineProps<ChatComposerInputProps>(), {
  value: undefined,
  onChange: undefined,
  placeholder: undefined,
  maxRows: 8,
  triggers: undefined,
  debounceMs: 150,
  hasHistory: true,
  label: undefined,
  isDisabled: undefined,
  onPaste: undefined,
  pasteAsToken: undefined,
  onFiles: undefined,
  onSubmit: undefined,
  onKeyDown: undefined,
  enterKeyHint: 'send',
});

const LINE_HEIGHT_PX = 22;

const composerCtx = useChatComposerContext();
const emit = defineEmits<{
  (event: 'update:value', value: string): void;
  (event: 'change', value: string): void;
}>();

const attrs = useAttrs();
const baseThemeProps = themeProps('chat-composer-input');
const describedBy = computed(() => attrs['aria-describedby'] as string | undefined);

const hasControlledValueProp = computed(() => props.value !== undefined);
const isDisabled = computed(() => props.isDisabled ?? composerCtx?.isDisabled ?? false);
const label = computed(
  () => props.label ?? translate('@astryx.chat.composerInput.label'),
);
const placeholder = computed(
  () =>
    props.placeholder ??
    composerCtx?.placeholder ??
    translate('@astryx.chat.composer.placeholder'),
);

// ---------------------------------------------------------------------------
// value 同步（官方 useControllableState + pending echo 语义）
// ---------------------------------------------------------------------------
const internalValue = ref('');
const currentValue = computed<string>(() =>
  hasControlledValueProp.value
    ? (props.value ?? '')
    : (composerCtx?.value ?? internalValue.value),
);

function onChange(nextValue: string): void {
  if (hasControlledValueProp.value) {
    emit('change', nextValue);
    emit('update:value', nextValue);
    return;
  }
  const ctxChange = composerCtx?.onChange;
  ctxChange?.(nextValue);
  emit('update:value', nextValue);
  if (!ctxChange || props.onChange !== ctxChange) emit('change', nextValue);
}

const editableEl = ref<HTMLElement | null>(null);
const rootEl = ref<HTMLDivElement | null>(null);
const isKeyboardSurface = useKeyboardSurface();
useMobileKeyboard(editableEl, {isEnabled: !isKeyboardSurface});
const isEmpty = ref(true);
const pendingEchoValue = ref<string | undefined>(undefined);
let emitChangeVersion = 0;

let history: string[] = [];
let historyIndex = -1;
let currentDraft = '';

/** 官方 `serialize(node)`：文本 + token 值 + `<br>` → `\n`。 */
function serialize(node: Node): string {
  let result = '';
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) {
      result += child.textContent ?? '';
    } else if (child instanceof HTMLElement) {
      if (child.hasAttribute('data-astryx-dictation-interim')) continue;
      if (child.hasAttribute('data-astryx-token')) {
        result += child.getAttribute('data-astryx-token-value') ?? '';
      } else if (child.tagName === 'BR') {
        result += '\n';
      } else {
        result += serialize(child);
      }
    }
  }
  return result;
}

function emitChange(): void {
  const editable = editableEl.value;
  if (isDisabled.value || editable == null) {
    return;
  }
  const text = serialize(editable);
  const hasTokens =
    editable.querySelector('[data-astryx-token], [data-astryx-dictation-interim]') != null;
  const trimmedEmpty = text.trim().length === 0 && !hasTokens;
  const nextValue = trimmedEmpty ? '' : text;
  pendingEchoValue.value = nextValue;
  isEmpty.value = trimmedEmpty;
  emitChangeVersion += 1;
  onChange(nextValue);
  cleanupPortals();
}

// 受控值回灌 DOM（跳过自己 emit 的 echo）
function syncValue(value: string | undefined): void {
  const editable = editableEl.value;
  if (value === undefined || editable == null) {
    return;
  }
  if (value === pendingEchoValue.value) {
    pendingEchoValue.value = undefined;
    return;
  }
  if (serialize(editable) !== value) {
    pendingEchoValue.value = undefined;
    const wasFocused = editable.ownerDocument.activeElement === editable;
    editable.textContent = value;
    cleanupPortals();
    if (wasFocused) {
      placeCaretAtEnd(editable);
    }
    isEmpty.value = value.length === 0;
  } else {
    pendingEchoValue.value = undefined;
  }
}

watch(currentValue, value => syncValue(value));

// ---------------------------------------------------------------------------
// Token 管理（官方 useChatComposerTokens 子集）
// ---------------------------------------------------------------------------
const tokens = useChatComposerTokens({editableRef: editableEl, onEmitChange: emitChange});
const {cleanupPortals, insertToken, expandToken, handleKeyDown: handleTokenKeyDown} = tokens;
const tokenPortals = computed(() => tokens.tokenPortals);

function isLongPastedText(token: ChatComposerToken): boolean {
  return token.value.length > (props.pasteAsToken === false ? Number.POSITIVE_INFINITY : 200);
}

// ---------------------------------------------------------------------------
// focus / 编辑器控制
// ---------------------------------------------------------------------------
function focusEditable(): void {
  const editable = editableEl.value;
  if (editable == null) {
    return;
  }
  const existing = getSelectionRangeInside(editable);
  focusInKeyboardSurface(editable, isKeyboardSurface);
  if (existing) {
    restoreSelectionRange(existing);
    return;
  }
  placeCaretAtEnd(editable);
}

function focusEditableAtEnd(): void {
  const editable = editableEl.value;
  if (editable == null) {
    return;
  }
  focusInKeyboardSurface(editable, isKeyboardSurface);
  placeCaretAtEnd(editable);
}

function insertTextWithoutEmit(text: string): void {
  const editable = editableEl.value;
  if (editable == null) {
    return;
  }
  insertTextAtCursor(editable, text);
}

function insertText(text: string): void {
  insertTextWithoutEmit(text);
  emitChange();
}

const handle: ChatComposerInputHandle = {
  insertToken: token => {
    if (isDisabled.value) return undefined;
    const id = insertToken(token);
    if (id != null) emitChange();
    return id;
  },
  expandToken: id => { if (!isDisabled.value) expandToken(id); },
  insertText: text => { if (!isDisabled.value) insertText(text); },
  focus: focusEditable,
  getEditableElement: () => editableEl.value,
  getValue: () => serialize(editableEl.value ?? document.createElement('div')),
};

const selfRef: {value: ChatComposerInputHandle | null} = {value: handle};

defineExpose({...handle, el: rootEl});

// 向 composer shell 注册 focus 控制
const inputControlRef = composerCtx?.inputControlRef;
onMounted(() => {
  // 官方 useEffect 在挂载后把受控值写入 contentEditable（SSR 不写入）。
  syncValue(currentValue.value);
  if (inputControlRef != null) {
    inputControlRef.current = {focus: focusEditableAtEnd};
  }
});
useImperativeHandle(() => props.handleRef, handle);
onBeforeUnmount(() => {
  if (inputControlRef != null) {
    inputControlRef.current = null;
  }
});

// ---------------------------------------------------------------------------
// Paste-as-token（官方默认实现内联；可按 props 覆盖/关闭）
// ---------------------------------------------------------------------------
const defaultPasteAsToken: ChatComposerPasteAsToken = {
  onPaste: (_event, text) => {
    if (text.length <= 200) {
      return false;
    }
    selfRef.value?.insertToken({
      value: text,
      label: formatPastedTextLabel(text, translate),
      variant: 'neutral',
    });
    return true;
  },
};

type ChatComposerPasteAsToken = {onPaste: PasteAsTokenEventHandler};

const pasteAsToken = computed<ChatComposerPasteAsToken | null>(() => {
  if (props.pasteAsToken === false) {
    return null;
  }
  return props.pasteAsToken ?? defaultPasteAsToken;
});

// ---------------------------------------------------------------------------
// 输入事件
// ---------------------------------------------------------------------------
const triggerMenu = useTriggerMenu({
  editable: editableEl,
  disabled: () => isDisabled.value,
  triggers: () => props.triggers,
  debounceMs: () => props.debounceMs,
  onInsertToken: insertToken,
  onInsertText: insertTextWithoutEmit,
  onEmitChange: emitChange,
});
const {TriggerMenu, editorAria} = triggerMenu;

function handleInput(): void {
  if (isDisabled.value) return;
  emitChange();
  triggerMenu.handleInput();
}

function handleEditorClick(): void {
  if (!isDisabled.value && triggerMenu.active.value != null) triggerMenu.handleInput();
}

function getEditable(): HTMLElement | null {
  return editableEl.value;
}

const onSubmitValue = (value: string): void => {
  const submit = props.onSubmit ?? composerCtx?.onSubmit;
  submit?.(value);
};

const handleKeyDown = (event: KeyboardEvent): void => {
  if (isDisabled.value) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
    }
    return;
  }

  if (triggerMenu.handleKeyDown(event)) return;

  props.onKeyDown?.(event);
  if (event.defaultPrevented) {
    return;
  }

  if (handleTokenKeyDown(event)) {
    return;
  }

  if (event.key === 'Enter' && !event.shiftKey) {
    if (isImeKeyEvent(event)) {
      return;
    }
    event.preventDefault();
    const editable = getEditable();
    if (editable == null) {
      return;
    }
    const text = serialize(editable).trim();
    if (!text) {
      return;
    }
    if (props.hasHistory) {
      history.push(text);
      historyIndex = -1;
      currentDraft = '';
    }
    onSubmitValue(text);
    triggerMenu.reset();
    editable.textContent = '';
    cleanupPortals();
    isEmpty.value = true;
    onChange('');
    return;
  }

  if (props.hasHistory && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
    const editable = getEditable();
    if (editable == null) {
      return;
    }
    ensureCaretInside(editable);
    const selection = window.getSelection();
    const isCollapsed = selection?.isCollapsed ?? true;
    const atStart = isSelectionAtStart(editable);
    const atEnd = isSelectionAtEnd(editable);
    const canRecallPrev = atStart && (isCollapsed || atEnd);
    const canRecallNext = atEnd && (isCollapsed || atStart);
    if (event.key === 'ArrowUp' ? !canRecallPrev : !canRecallNext) {
      return;
    }
    if (history.length === 0) {
      return;
    }
    const text = serialize(editable);
    if (event.key === 'ArrowUp') {
      if (historyIndex === -1) {
        currentDraft = text;
      }
      const nextIndex =
        historyIndex === -1 ? history.length - 1 : Math.max(0, historyIndex - 1);
      historyIndex = nextIndex;
      editable.textContent = history[nextIndex] ?? '';
      selectAll(editable);
      emitChange();
      event.preventDefault();
    } else if (event.key === 'ArrowDown' && historyIndex !== -1) {
      const nextIndex = historyIndex + 1;
      if (nextIndex >= history.length) {
        historyIndex = -1;
        editable.textContent = currentDraft;
        if (currentDraft) {
          selectAll(editable);
        }
      } else {
        historyIndex = nextIndex;
        editable.textContent = history[nextIndex] ?? '';
        selectAll(editable);
      }
      emitChange();
      event.preventDefault();
    }
  }
};

const handlePaste = (event: ClipboardEvent): void => {
  if (isDisabled.value) {
    event.preventDefault();
    return;
  }
  const editable = getEditable();
  if (editable == null) {
    return;
  }
  if (tokens.handlePaste(event)) return;

  const clipboard = event.clipboardData;
  if (clipboard == null) {
    return;
  }

  const files = Array.from(clipboard.files);
  if (files.length > 0) {
    event.preventDefault();
    props.onFiles?.(files);
    return;
  }

  event.preventDefault();
  const text = clipboard.getData('text/plain');

  const versionBeforeConsumer = emitChangeVersion;
  const handled = props.onPaste?.(event, text);
  if (handled) {
    if (emitChangeVersion === versionBeforeConsumer) {
      emitChange();
    }
    return;
  }

  const versionBeforeToken = emitChangeVersion;
  if (pasteAsToken.value?.onPaste(event, text)) {
    if (emitChangeVersion === versionBeforeToken) {
      emitChange();
    }
    return;
  }

  insertTextAtCursor(editable, text);
  emitChange();
};

const handleDragOver = (event: DragEvent): void => {
  if (event.dataTransfer != null && Array.from(event.dataTransfer.types).includes('Files')) {
    event.preventDefault();
  }
};

const handleDrop = (event: DragEvent): void => {
  if (isDisabled.value) {
    event.preventDefault();
    return;
  }
  const files = event.dataTransfer == null ? [] : Array.from(event.dataTransfer.files);
  if (files.length === 0) {
    return;
  }
  event.preventDefault();
  props.onFiles?.(files);
};

const maxHeight = computed(() => props.maxRows * LINE_HEIGHT_PX);

// ---------------------------------------------------------------------------
// 根元素 attrs（禁用时摘掉调用方 on*）
// ---------------------------------------------------------------------------
const rootProps = computed(() =>
  mergeRootProps(baseThemeProps, withholdCallerHandlers(attrs, isDisabled.value)),
);
</script>

<style>
@layer astryx-base {
  .astryx-chat-composer-input {
    position: relative;
    display: flex;
    flex-direction: column;
    min-height: 22px;
  }
  .astryx-chat-composer-input__editable {
    min-height: 22px;
    outline: none;
    white-space: pre-wrap;
    word-break: break-word;
    overflow-y: auto;
    font-size: var(--text-body-size);
    line-height: 22px;
    font-family: var(--font-family-body);
    color: var(--color-text-primary);
    caret-color: var(--color-accent);
    padding-inline: var(--spacing-1);
  }
  @media (pointer: coarse) {
    @supports (-webkit-touch-callout: none) {
      .astryx-chat-composer-input__editable {
        font-size: max(1rem, var(--text-body-size));
      }
    }
  }
  .astryx-chat-composer-input__placeholder {
    position: absolute;
    top: 0;
    inset-inline-start: 0;
    inset-inline-end: 0;
    pointer-events: none;
    color: var(--color-text-secondary);
    font-size: var(--text-body-size);
    line-height: 22px;
    font-family: var(--font-family-body);
    user-select: none;
    padding-inline: var(--spacing-1);
  }
  @media (pointer: coarse) {
    @supports (-webkit-touch-callout: none) {
      .astryx-chat-composer-input__placeholder {
        font-size: max(1rem, var(--text-body-size));
      }
    }
  }
  .astryx-chat-composer-input--disabled {
    opacity: 0.5;
    pointer-events: none;
  }
  .astryx-chat-composer-input__token-span {
    display: inline-flex;
    align-items: center;
    height: 1lh;
    vertical-align: top;
  }

  /* ==========================================================================
   * Trigger menu styling from useTriggerMenu.tsx.
   * ======================================================================== */
  .astryx-chat-composer-input__menu-dropdown {
    box-sizing: border-box;
    max-height: 240px;
    overflow-y: auto;
    padding: var(--spacing-1);
    min-width: 180px;
  }
  .astryx-chat-composer-input__menu-surface {
    min-width: 180px;
  }
  .astryx-chat-composer-input__menu-item {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    width: 100%;
    padding: var(--spacing-2);
    border-radius: var(--radius-element);
    cursor: pointer;
    outline: none;
    background-color: transparent;
    border-width: 0;
    border-style: none;
    text-align: start;
    font-family: var(--font-family-body);
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    color: var(--color-text-primary);
  }
  .astryx-chat-composer-input__menu-item:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  .astryx-chat-composer-input__menu-item--highlighted {
    background-color: var(--color-overlay-hover);
  }
  .astryx-chat-composer-input__menu-item-label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .astryx-chat-composer-input__menu-empty {
    padding: var(--spacing-3);
    text-align: center;
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
  }
  .astryx-chat-composer-input__menu-loading {
    padding: var(--spacing-3);
    text-align: center;
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
  }
  .astryx-chat-composer-input__menu-group-heading {
    padding-inline: var(--spacing-2);
    padding-block-start: var(--spacing-2);
    padding-block-end: var(--spacing-1);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
    user-select: none;
  }
}
</style>
