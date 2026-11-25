// Copyright (c) Meta Platforms, Inc. and affiliates.
// ChatComposerInput parity fixtures。

/**
 * @file ChatComposerInput.fixtures.ts
 * @output ChatComposerInput 的 parity fixtures
 * @position `node scripts/parity/parity-dom.mjs ChatComposerInput` 的输入。
 *
 * 覆盖：默认（空值 → placeholder 层 + textbox aria）、placeholder 覆盖、
 * isDisabled（aria-disabled + contenteditable=false + role/aria 回退）、
 * 受控 value、maxRows（内联 max-height）、enterKeyHint、hasHistory=false、
 * aria-describedby 透传、className。
 *
 * 未覆盖（见 docs/parity/Chat.md）：`triggers`（触发菜单 UI 未移植，仅
 * combobox aria）、`pasteAsToken` / `handleRef` 等函数型 props、token portal。
 */

export const fixtures = [
  {name: 'default', props: {}},
  {name: 'placeholder', props: {placeholder: 'Type here'}},
  {name: 'label', props: {label: 'Composer'}},
  {name: 'disabled', props: {isDisabled: true}},
  {name: 'controlled-value', props: {value: 'Hello world'}},
  {name: 'max-rows-3', props: {maxRows: 3}},
  {name: 'enter-key-hint-enter', props: {enterKeyHint: 'enter'}},
  {name: 'no-history', props: {hasHistory: false}},
  {
    name: 'described-by',
    props: {'aria-describedby': 'hint', 'data-testid': 'input'},
  },
  {name: 'class-name', props: {className: 'consumer-class'}},
] as const;
