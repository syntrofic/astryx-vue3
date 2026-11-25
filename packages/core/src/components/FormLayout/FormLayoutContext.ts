// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/FormLayout/FormLayoutContext.ts（71 行）

/**
 * @file FormLayoutContext.ts
 * @input none（纯类型 + InjectionKey）
 * @output FormLayoutContext / FormLayoutDirection / FormOptionality / EntryErrorBehavior
 * @position 表单族共享上下文：Field / FieldLabel 用它切 `horizontal-labels` 与
 *   Required/Optional 标记；输入控件用它解析 entry-error 行为。
 *
 * 官方用 `createLayerScopedContext<…>('FormLayoutContext', 1, {direction:'vertical'})`：
 * 默认 `{direction:'vertical'}`，Layer 边界会重置为默认值。Layer（Tier 2）尚未移植，
 * 因此 Vue 版当前是普通 `InjectionKey` + `inject(…, default)`（默认值语义一致，
 * 唯一差异是跨 Layer 不会重置，登记在 docs/parity/FormLayout.md）。
 */

import {createLayerScopedContext} from '../Layer/layerScopedContext';
import {
  computed,
  inject,
  unref,
  type ComputedRef,
  type MaybeRef,
} from 'vue';

/**
 * Direction of form field arrangement.
 *
 * - `'vertical'` — Fields stack top-to-bottom (default). Most common.
 * - `'horizontal'` — Fields occupy one `1fr` CSS Grid track per child in logical inline order.
 * - `'horizontal-labels'` — Fields stack vertically while labels sit beside
 *   their inputs on the inline-start side (settings/admin panel pattern).
 */
export type FormLayoutDirection =
  | 'vertical'
  | 'horizontal'
  | 'horizontal-labels';

/**
 * Which state a form treats as its default, so only the *exception* carries a
 * visible optional/required indicator.
 *
 * - `'optional'` — fields are optional unless a field opts into `isRequired`;
 *   only required fields show an indicator.
 * - `'required'` — fields are required unless a field opts into `isOptional`;
 *   only optional fields show an indicator.
 */
export type FormOptionality = 'optional' | 'required';

/**
 * When an input that checks its own entries shows its entry error.
 *
 * - `'complete'` — the input shows the error at its own moment.
 * - `'blur-or-enter'` — the input holds the error until Enter or blur.
 */
export type EntryErrorBehavior = 'complete' | 'blur-or-enter';

/** 官方 FormLayoutContext 的 value 形状（逐字段一致）。 */
export interface FormLayoutContextValue {
  direction: FormLayoutDirection;
  defaultOptionality?: FormOptionality;
  defaultEntryErrorBehavior?: EntryErrorBehavior;
}

/** 官方 `createLayerScopedContext` 默认值：`{direction: 'vertical'}`。 */
export const FORM_LAYOUT_CONTEXT_DEFAULT: FormLayoutContextValue = {
  direction: 'vertical',
};

/**
 * 表单布局上下文的 provide/inject key。
 *
 * Vue 版偏差：官方 context value 是普通对象（React 重渲染时重新读取）；
 * Vue 用 `MaybeRef` 承载，provide 一个 computed，消费方经 `useFormLayoutContext()`
 * 拿到响应式只读对象（语义等价，见 docs/parity/FormLayout.md）。
 */
export const FormLayoutContext = createLayerScopedContext<MaybeRef<FormLayoutContextValue>>(
  'FormLayoutContext',
  1,
  FORM_LAYOUT_CONTEXT_DEFAULT,
);

/**
 * 读取最近的 FormLayout 上下文；不在任何 FormLayout 内时返回官方默认值
 * `{direction: 'vertical'}`。返回 computed（响应 direction/defaultOptionality 变化）。
 */
export function useFormLayoutContext(): ComputedRef<FormLayoutContextValue> {
  const injected = inject(FormLayoutContext, null);
  return computed(
    () =>
      (injected == null ? null : unref(injected)) ??
      FORM_LAYOUT_CONTEXT_DEFAULT,
  );
}
