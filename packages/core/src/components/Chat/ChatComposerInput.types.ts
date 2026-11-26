// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatComposerInput.tsx（类型部分）

/**
 * @file ChatComposerInput.types.ts
 * @output ChatComposerInputProps / ChatComposerInputHandle /
 *   ChatComposerTokenElementProps / ChatComposerTrigger / ChatComposerTriggerItem
 * @position ChatComposerInput 公共类型；与官方 .d.ts 对齐（differences 见 README）。
 */

import type {ChatContent, XStyle} from './chatTypes';
import type {ChatComposerToken} from './chatComposerToken';
import type {SearchableItem, SearchSource} from '../Typeahead';
import type {VueRef} from '../../composables/useMergedRefs';

/** Imperative handle exposed by ChatComposerInput via template ref / defineExpose */
export interface ChatComposerInputHandle {
  /** Insert a token (badge chip) at the current cursor position */
  insertToken: (token: ChatComposerToken) => string | undefined;
  /** Expand a token — replace the token span with its serialized text value */
  expandToken: (id: string) => void;
  /** Insert plain text at the current cursor position */
  insertText: (text: string) => void;
  /** Focus the input */
  focus: () => void;
  /** @internal The contenteditable this handle owns. */
  getEditableElement?: () => HTMLElement | null;
  /** Get the current serialized value */
  getValue: () => string;
}

export interface ChatComposerTokenElementProps {
  /** Token rendered as a Badge or by its custom render function. */
  token: ChatComposerToken;
  /** Receives the native token wrapper. */
  elementRef?: VueRef<HTMLSpanElement>;
  /** 普通 CSS 属性对象 / 数组。 */
  xstyle?: XStyle;
  /** 迁移别名：React className → Vue class。 */
  className?: string;
  /** React 的 style prop（迁移兼容）。 */
  style?: Record<string, string | number>;
}

export type ChatComposerTriggerItem = SearchableItem;

export type ChatComposerTrigger = {
  /** Character that activates this trigger menu (e.g. '@', '/') */
  character: string;
  /** Search source providing items for this trigger. */
  searchSource: SearchSource;
  /** How to render each item in the trigger menu. */
  renderItem?: (item: SearchableItem) => ChatContent;
  /** What to insert when an item is selected. */
  onSelect: (item: SearchableItem) => string | ChatComposerToken;
  /** Parse serialized tokens back into rendered tokens. */
  deserialize?: (value: string) => ChatComposerToken | null;
  /** Content shown when the query matched nothing. */
  emptySearchText?: ChatContent;
  /** Text shown during async search. @default 'Searching…' */
  loadingText?: string;
  /** Accessible label for the menu. @default 'Suggestions' */
  menuLabel?: string;
  /** Whether the query continues past spaces. @default false */
  hasMultiWordQuery?: boolean;
};

export type PasteAsTokenEventHandler = (
  event: ClipboardEvent,
  text: string,
) => boolean;

export interface ChatComposerInputProps {
  /** Controlled value */
  value?: string;
  /** Access the editor's focus and token operations. */
  handleRef?: VueRef<ChatComposerInputHandle>;
  /** Change handler */
  onChange?: (value: string) => void;
  /** Placeholder text. @default 'Type a message…' */
  placeholder?: string;
  /** Max rows before scrolling. @default 8 */
  maxRows?: number;
  /** Trigger definitions for @ menus, / commands, etc. */
  triggers?: ChatComposerTrigger[];
  /** Debounce delay in ms before triggering async search. @default 150 */
  debounceMs?: number;
  /** Enable message history recall. @default true */
  hasHistory?: boolean;
  /** Accessible label. @default 'Message input' */
  label?: string;
  /** Disabled state. @default false */
  isDisabled?: boolean;
  /**
   * Paste handler. Called with the plain text before insertion. Return true to
   * handle the paste yourself.
   */
  onPaste?: (event: ClipboardEvent, text: string) => boolean | void;
  /**
   * Paste-as-token behavior. Defaults to converting pastes over 200 chars into
   * token chips. Pass a custom implementation to override, or false to disable.
   */
  pasteAsToken?: {onPaste: PasteAsTokenEventHandler} | false;
  /** File drop/paste handler */
  onFiles?: (files: File[]) => void;
  /** Submit handler (Enter without Shift) */
  onSubmit?: (value: string) => void;
  /** Key-down handler invoked before the built-in Enter/history behavior. */
  onKeyDown?: (event: KeyboardEvent) => void;
  /**
   * What the Return key of a touch keyboard says.
   * @default 'send'
   */
  enterKeyHint?: 'enter' | 'done' | 'go' | 'next' | 'previous' | 'search' | 'send';
  /** 普通 CSS 属性对象 / 数组。 */
  xstyle?: XStyle;
  /** 迁移别名：React className → Vue class。 */
  className?: string;
  /** React 的 style prop（迁移兼容）。 */
  style?: Record<string, string | number>;
}
