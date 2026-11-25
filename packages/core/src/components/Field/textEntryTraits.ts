// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Field/textEntryTraits.ts（116 行）

/**
 * @file textEntryTraits.ts
 * @input 文本字段的键盘特征 props
 * @output EnterKeyHint / InputMode / AutoCapitalize / TextEntryTraitProps /
 *   TextEntryTraitAttributes / textEntryTraitAttributes
 * @position 文本输入族共享：TextInput / TextArea / 搜索输入（PanelSearchInput、
 *   CommandPaletteInput）用它把「触摸键盘该显示什么」映射成原生属性。
 */

/**
 * What the Return key of a touch keyboard says. iOS gives `done`, `go`,
 * `next`, `search` and `send` their own key; `enter` and `previous` keep the
 * plain Return key.
 */
export type EnterKeyHint =
  | 'enter'
  | 'done'
  | 'go'
  | 'next'
  | 'previous'
  | 'search'
  | 'send';

/**
 * Which touch keyboard a field asks for, by the HTML standard's `inputmode` values.
 */
export type InputMode =
  | 'none'
  | 'text'
  | 'tel'
  | 'url'
  | 'email'
  | 'numeric'
  | 'decimal'
  | 'search';

/**
 * When a touch keyboard capitalizes as you type.
 */
export type AutoCapitalize =
  | 'off'
  | 'none'
  | 'on'
  | 'sentences'
  | 'words'
  | 'characters';

/**
 * Keyboard traits of a text field: a prop mixin for TextInput and TextArea,
 * not a component's props. An absent prop renders no attribute, so the
 * browser keeps its own default.
 */
export interface TextEntryTraitProps {
  /** What the Return key of a touch keyboard says (the native `enterkeyhint`). */
  enterKeyHint?: EnterKeyHint;
  /** Which touch keyboard the field asks for (the native `inputmode`). */
  inputMode?: InputMode;
  /** When a touch keyboard capitalizes as you type (the native `autocapitalize`). */
  autoCapitalize?: AutoCapitalize;
  /** Whether a touch keyboard corrects words as you type (the native `autocorrect`). */
  hasAutoCorrect?: boolean;
}

/** The native attributes the traits render as. */
export interface TextEntryTraitAttributes {
  enterKeyHint?: EnterKeyHint;
  inputMode?: InputMode;
  autoCapitalize?: AutoCapitalize;
  autoCorrect?: 'on' | 'off';
}

/**
 * Maps keyboard-trait props onto the native attributes for the editable
 * element. Absent props produce no attribute.
 *
 * @example
 * ```
 * textEntryTraitAttributes({enterKeyHint: 'search', hasAutoCorrect: false})
 * // → {enterKeyHint: 'search', autoCorrect: 'off'}
 * ```
 */
export function textEntryTraitAttributes({
  enterKeyHint,
  inputMode,
  autoCapitalize,
  hasAutoCorrect,
}: TextEntryTraitProps): TextEntryTraitAttributes {
  const attributes: TextEntryTraitAttributes = {};
  if (enterKeyHint != null) {
    attributes.enterKeyHint = enterKeyHint;
  }
  if (inputMode != null) {
    attributes.inputMode = inputMode;
  }
  if (autoCapitalize != null) {
    attributes.autoCapitalize = autoCapitalize;
  }
  if (hasAutoCorrect != null) {
    attributes.autoCorrect = hasAutoCorrect ? 'on' : 'off';
  }
  return attributes;
}
