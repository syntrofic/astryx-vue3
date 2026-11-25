// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/FormLayout/FormLayout.tsx（类型部分）

/**
 * @file FormLayout.types.ts
 * @output FormLayoutProps
 * @position FormLayout 公共类型，与官方 .d.ts 逐条对齐。
 */

import type {XStyle} from '../../utils';
import type {
  EntryErrorBehavior,
  FormLayoutDirection,
  FormOptionality,
} from './FormLayoutContext';

/**
 * 官方 `FormLayoutProps` 的 Vue 映射。
 *
 * 官方 `BaseProps<HTMLDivElement>` 里的 `style` / `id` / `aria-*` /
 * `data-*` / 原生事件在 Vue 里走 attrs 透传（ADR-5），因此这里只保留组件自身
 * 声明的 props。
 */
export interface FormLayoutProps {
  /** Additional classes on the component element. */
  className?: string;

  /**
   * 表单字段（官方 children → 默认插槽）。
   */
  // children: ReactNode —— 默认插槽

  /**
   * Direction of field arrangement.
   *
   * - `'vertical'` — Fields stack top-to-bottom (default). Most common.
   * - `'horizontal'` — Fields occupy one `1fr` CSS Grid track per child in
   *   logical inline order.
   * - `'horizontal-labels'` — CSS Grid with labels beside their inputs on the
   *   inline-start side. Collapses to vertical when the viewport is narrow
   *   (≤480px).
   *
   * @default 'vertical'
   */
  direction?: FormLayoutDirection;

  /**
   * Which state the form treats as its default, so only the *exception* carries
   * a visible optional/required indicator. It also resolves each field's
   * `aria-required`.
   *
   * - `'optional'` — fields read as optional; only a field with `isRequired`
   *   shows an indicator.
   * - `'required'` — fields read as required; only a field with `isOptional`
   *   shows an indicator.
   * - unset — `isRequired` and `isOptional` each show their own indicator.
   *
   * An inner `FormLayout` shadows an outer one.
   */
  defaultOptionality?: FormOptionality;

  /**
   * When DateInput / DateTimeInput / TimeInput / NumberInput fields in this
   * layout show their own entry errors.
   *
   * - `'complete'` — each field shows the error at its own moment.
   * - `'blur-or-enter'` — each field holds every sign of the error until Enter
   *   or blur.
   * - unset — the same as `'complete'`.
   */
  defaultEntryErrorBehavior?: EntryErrorBehavior;

  /**
   * 布局自定义样式（外边距、定位、尺寸）。官方 StyleXStyles；Vue 版接受普通
   * CSS 属性对象或数组，合并进根元素内联样式（ADR-5）。
   */
  xstyle?: XStyle;
}
