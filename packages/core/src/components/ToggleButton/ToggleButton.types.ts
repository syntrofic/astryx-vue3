// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/ToggleButton/ToggleButton.tsx（类型部分）

/**
 * @file ToggleButton.types.ts
 * @output ToggleButtonProps
 * @position ToggleButton 公共类型，与官方 .d.ts 逐条对齐。
 */

import type {VNodeArrayChildren} from 'vue';
import type {Elevation, XStyle} from '../../utils';
import type {ButtonContent, ButtonSize} from '../Button';

export interface ToggleButtonProps {
  /**
   * Accessible label for the button (required).
   * Used as visible text, or as aria-label for icon-only buttons.
   */
  label: string;

  /**
   * Whether the button is currently pressed/active.
   * When used inside ToggleButtonGroup, this is controlled by the group
   * and this prop is ignored.
   */
  isPressed?: boolean;

  /**
   * Called when the pressed state should change. Receives the next pressed
   * state and the originating click event. Call `event.preventDefault()` to
   * opt out of running `pressedChangeAction`.
   *
   * Vue 版同时以 `pressedChange` 事件发出（ADR-5），prop 形式保留以兼容官方迁移。
   */
  onPressedChange?: (
    isPressed: boolean,
    event: MouseEvent,
  ) => void;

  /**
   * Action handler for API- or navigation-backed toggles, run through Button's
   * clickAction transition after onPressedChange unless that callback prevents
   * default. Omit it for callback-only toggles that need no Action transition.
   * Ignored when a value identifies this button as a ToggleButtonGroup member.
   */
  pressedChangeAction?: (isPressed: boolean) => void | Promise<void>;

  /**
   * The size of the toggle button.
   * When used inside ToggleButtonGroup, defaults to the group's size.
   * @default 'md'
   */
  size?: ButtonSize;

  /**
   * Resting elevation — the shadow depth the button sits at, mirroring
   * Button's `elevation` for floating (FAB-style) toggle buttons.
   * @default 'none'
   */
  elevation?: Elevation;

  /**
   * Whether the button is disabled.
   * When used inside ToggleButtonGroup, a disabled group disables this button
   * too, but an enabled group does not re-enable a button that disables itself.
   * @default false
   */
  isDisabled?: boolean;

  /**
   * Whether the button is in a loading state.
   * @default false
   */
  isLoading?: boolean;

  /**
   * Icon element rendered before the label text.
   * 也可用 `icon` 插槽提供（插槽优先）。
   */
  icon?: ButtonContent;

  /**
   * When true, renders as a square icon-only button with `label` as aria-label
   * and an automatic tooltip from the label.
   * @default false
   */
  isIconOnly?: boolean;

  /**
   * Icon element to render when the button is pressed. Falls back to `icon`.
   */
  pressedIcon?: ButtonContent;

  /**
   * Optional visible content. When provided, rendered instead of `label`
   * as the visible text.
   */
  children?: ButtonContent | VNodeArrayChildren;

  /** Tooltip text shown on hover. Passed through to Button. */
  tooltip?: string;

  /** Value identifier when used inside ToggleButtonGroup. */
  value?: string;

  /** 原生 click（官方 BaseProps 的 onClick，这里被 ToggleButton 自己的逻辑包裹）。 */
  onClick?: (event: MouseEvent) => void;

  /** 普通 CSS 属性对象（官方 StyleXStyles 的 Vue 等价物）。 */
  xstyle?: XStyle;
  className?: string;
}
