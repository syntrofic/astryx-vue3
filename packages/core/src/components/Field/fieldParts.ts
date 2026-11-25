// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Field/fieldParts.ts（174 行）

/**
 * @file fieldParts.ts
 * @input Field 家族共享的「Field 盒 / 控件盒」样式 props
 * @output FieldInputForbiddenStyleProp / FieldContainerStyleProps /
 *   FieldControlStyleProps / FieldPartStyleProps / FieldInputBaseProps /
 *   FieldContainerTarget / FieldInputStyling / useFieldInputStyling
 * @position 所有「由 Field 包裹」的输入控件的样式契约（family:input-fields FR10）：
 *   base props 落到主语义控件；没有根 `xstyle`/`className`/`style`；
 *   `container*` 作用于 Field 盒，`control*` 作用于视觉控件盒。
 *
 * Vue 语义差异（登记在 docs/parity/Field.md）：
 * - 官方 hook 返回同步值；Vue 版返回 `hasFieldBox` 与 `container` 的 computed
 *   （FormLayout direction 变化时响应）。
 * - `useDevWarning` 的 condition 需要 getter；Vue 版在挂载后判定一次（与官方
 *   effect 时机一致，变化的 props 不重复判定；官方每次渲染都会重新判定）。
 */

import {computed, type CSSProperties, type ComputedRef} from 'vue';
import type {XStyle} from '../../utils';
import {useDevWarning} from '../../composables';
import {useInputGroupContext} from '../InputGroup';
import {useFormLayoutContext} from '../FormLayout';

/** Root styling props a Field-composed input does not accept. */
export type FieldInputForbiddenStyleProp = 'xstyle' | 'className' | 'style';

/** Styling for the Field box (label, control, and status together). */
export interface FieldContainerStyleProps {
  /**
   * 作用于 Field 盒（label / control / status 的整体）的样式。
   * 在 InputGroup 内与 `horizontal-labels` FormLayout 下不渲染 Field 盒，因此无效。
   */
  containerXstyle?: XStyle;
  /** Field 盒的 class 名；作用范围同 `containerXstyle`。 */
  containerClassName?: string;
  /** Field 盒的内联样式；作用范围同 `containerXstyle`。 */
  containerStyle?: CSSProperties;
}

/** Styling for the visual control box (border, background, icons, end controls). */
export interface FieldControlStyleProps {
  /**
   * 作用于视觉控件盒（画边框/背景、装图标与尾部控件）的样式，绝不是原生 input。
   */
  controlXstyle?: XStyle;
  /** 视觉控件盒的 class 名。 */
  controlClassName?: string;
  /** 视觉控件盒的内联样式。 */
  controlStyle?: CSSProperties;
}

export interface FieldPartStyleProps
  extends FieldContainerStyleProps, FieldControlStyleProps {}

/**
 * BaseProps for a Field-composed input. 根 `xstyle`/`className`/`style` 被移除，
 * 传了就是类型错误；字段样式走 `container*`，控件盒走 `control*`。
 */
export interface FieldInputBaseProps {
  containerXstyle?: XStyle;
  containerClassName?: string;
  containerStyle?: CSSProperties;
  controlXstyle?: XStyle;
  controlClassName?: string;
  controlStyle?: CSSProperties;
}

/** Styling props to pass to Field's own `xstyle`/`className`/`style`. */
export interface FieldContainerTarget {
  xstyle?: XStyle;
  className?: string;
  style?: CSSProperties;
}

export interface FieldInputStyling<R = Record<string, unknown>> {
  /** 调用方剩余 props（已摘掉未类型化的根样式）。 */
  rest: R;
  /**
   * 是否渲染 Field 盒：在 InputGroup 内、或 `horizontal-labels` FormLayout 下为
   * false（那里 Field 把子节点放进表单列，不画自己的盒子）。
   */
  hasFieldBox: ComputedRef<boolean>;
  /** 展开到 `<Field>` 的 `container*` 映射；无 Field 盒时为空对象。 */
  container: ComputedRef<FieldContainerTarget>;
}

const ROOT_STYLING_MESSAGE =
  '`xstyle`, `className`, and `style` are not supported on Field-composed inputs and were ignored. ' +
  'Style the field with `containerXstyle`/`containerClassName`/`containerStyle` and the control box with ' +
  '`controlXstyle`/`controlClassName`/`controlStyle`.';

const CONTAINER_WITHOUT_FIELD_MESSAGE =
  '`containerXstyle`/`containerClassName`/`containerStyle` have no effect here because no Field box renders ' +
  '(inside InputGroup or a `horizontal-labels` FormLayout). Inside InputGroup, style the InputGroup.';

/**
 * 解析 Field-composed 输入控件的 FR10 样式契约。
 *
 * @param component - 组件名（警告前缀）
 * @param restProps - 调用方剩余 props（含可能未类型化的根样式）
 * @param containerProps - 调用方传入的 `container*`
 */
export function useFieldInputStyling<R extends object>(
  component: string,
  restProps: R,
  containerProps: FieldContainerStyleProps,
): FieldInputStyling<R> {
  const inputGroup = useInputGroupContext();
  const formLayout = useFormLayoutContext();
  const hasFieldBox = computed(
    () => inputGroup.value == null && formLayout.value.direction !== 'horizontal-labels',
  );

  const untyped = restProps as R & {
    xstyle?: unknown;
    className?: unknown;
    style?: unknown;
  };
  const hasRootStyling =
    untyped.xstyle != null ||
    untyped.className != null ||
    untyped.style != null;
  let rest = restProps;
  if (hasRootStyling) {
    const {
      xstyle: _xstyle,
      className: _className,
      style: _style,
      ...remaining
    } = untyped;
    rest = remaining as R;
  }

  useDevWarning(component, ROOT_STYLING_MESSAGE, () => hasRootStyling);

  useDevWarning(
    component,
    CONTAINER_WITHOUT_FIELD_MESSAGE,
    () => !hasFieldBox.value && (containerProps.containerXstyle != null ||
      containerProps.containerClassName != null || containerProps.containerStyle != null),
  );

  // 只输出有值的键：`className: undefined` 落到原生元素上会被 Vue 的 DOM prop
  // alias（`className` ∈ HTMLElement）当成 class property 写回，客户端把已经合并
  // 的稳定类整体清空（G31）。`style` / `xstyle` 同样不下发无意义的 undefined。
  const container = computed<FieldContainerTarget>(() => {
    if (!hasFieldBox.value) return {};
    const {containerXstyle, containerClassName, containerStyle} = containerProps;
    const target: FieldContainerTarget = {};
    if (containerXstyle != null) target.xstyle = containerXstyle;
    if (containerClassName != null) target.className = containerClassName;
    if (containerStyle != null) target.style = containerStyle;
    return target;
  });

  return {rest, hasFieldBox, container};
}
