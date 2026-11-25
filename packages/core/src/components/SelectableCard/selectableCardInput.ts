// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/SelectableCard/selectableCardInput.ts

/**
 * @file selectableCardInput.ts
 * @output SelectableCardInput / SelectableCardInputKey / provideSelectableCardInput /
 *   useSelectableCardInput
 * @position 内部：单选的卡片组（官方 Lab 的 SelectableCardGroup 经
 *   `@astryxdesign/core/internal/selectable-card` 提供）让每张卡片的原生 input
 *   变成 radio。它**不是公开 API**，因此 SelectableCard 的公开 props 不变。
 *
 * Vue 差异：官方 React context 换为 `provide`/`inject` + `InjectionKey`。
 * 当前包内没有 SelectableCardGroup（Lab 未移植）→ 无 provider 时返回 null，
 * 卡片渲染自己的 checkbox（与官方无 provider 时一致）。
 */

import {inject, provide, type InjectionKey} from 'vue';

/** 卡片组给一张卡片的原生 input 配置。 */
export interface SelectableCardInput {
  /** `radio` 让卡片成为单选组中的一个选项。 */
  readonly type: 'checkbox' | 'radio';
  /** input 的 `name`。共享该 name 的 radio 组成一个原生组。 */
  readonly name: string;
  /** input 的 `value`。选中时 checkbox 卡片提交它。 */
  readonly value: string;
}

/** 卡片组注入的 input 上下文（无 provider 时为 null）。 */
export const SelectableCardInputKey: InjectionKey<SelectableCardInput | null> =
  Symbol('astryx.SelectableCardInput');

/** 供（未来的）SelectableCardGroup 提供 input 配置。 */
export function provideSelectableCardInput(
  input: SelectableCardInput | null,
): void {
  provide(SelectableCardInputKey, input);
}

/** 读取卡片组配置；无 provider 时返回 null（渲染 checkbox）。 */
export function useSelectableCardInput(): SelectableCardInput | null {
  return inject(SelectableCardInputKey, null);
}
