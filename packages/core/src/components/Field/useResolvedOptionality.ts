// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/useResolvedRequired.ts（的 useResolvedOptionality 子集）

/**
 * @file useResolvedOptionality.ts
 * @input isRequired / isOptional（MaybeRefOrGetter）
 * @output useResolvedOptionality —— 解析字段的有效必填状态与 label 上显示的标记
 * @position FieldLabel 用它决定显示 Required / Optional；后续输入控件用
 *   `useResolvedRequired` 决定 `aria-required`。
 *
 * 与 FormLayout `defaultOptionality` 的交互（逐行照抄官方注释表）：
 *
 *   defaultOptionality  isRequired            isOptional
 *   'optional'          → required marker     → (matches default, hidden)
 *   'required'          → (matches, hidden)   → optional marker
 *   unset               → required marker     → optional marker
 *
 * `isOptional` 优先于 `isRequired`。
 */

import {computed, toValue, type ComputedRef, type MaybeRefOrGetter} from 'vue';
import {useFormLayoutContext} from '../FormLayout';

/** A field's resolved optionality: what it announces and what its label shows. */
export interface ResolvedOptionality {
  /** The field's `aria-required`. */
  readonly isRequired: boolean;
  /** The label shows the "Required" marker, which is part of its name. */
  readonly showsRequiredMarker: boolean;
  /** The label shows the "Optional" marker. */
  readonly showsOptionalMarker: boolean;
}

/**
 * Resolve a field's optionality against a surrounding `FormLayout`'s
 * `defaultOptionality`.
 */
export function useResolvedOptionality({
  isRequired = false,
  isOptional = false,
}: {
  isRequired?: MaybeRefOrGetter<boolean>;
  isOptional?: MaybeRefOrGetter<boolean>;
}): ComputedRef<ResolvedOptionality> {
  const formLayout = useFormLayoutContext();
  return computed<ResolvedOptionality>(() => {
    const required = toValue(isRequired);
    const optional = toValue(isOptional);
    const defaultOptionality = formLayout.value.defaultOptionality;
    const showsOptionalMarker = optional && defaultOptionality !== 'optional';
    return {
      isRequired:
        !optional && (required || defaultOptionality === 'required'),
      showsRequiredMarker:
        !showsOptionalMarker && required && defaultOptionality !== 'required',
      showsOptionalMarker,
    };
  });
}

/**
 * Resolve a field's effective *required* state for `aria-required`, honoring a
 * surrounding `FormLayout`'s `defaultOptionality`.
 */
export function useResolvedRequired({
  isRequired = false,
  isOptional = false,
}: {
  isRequired?: MaybeRefOrGetter<boolean>;
  isOptional?: MaybeRefOrGetter<boolean>;
}): ComputedRef<boolean> {
  const resolved = useResolvedOptionality({isRequired, isOptional});
  return computed(() => resolved.value.isRequired);
}
