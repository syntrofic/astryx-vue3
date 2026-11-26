// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Selector/Selector.tsx（类型部分，2558 行）
//           + index.ts 的导出集合

/**
 * @file Selector.types.ts
 * @input 官方 SelectorSize / SelectorVariant / SelectorPresentation /
 *   SelectorStatusType / SelectorStatus / SelectorPropsBase /
 *   SelectorPropsNonClearable / SelectorPropsClearable / SelectorProps
 * @output Selector 家族的公共类型
 * @position Selector 类型唯一来源；Selector.vue / index.ts 使用
 *
 * Vue 映射（ADR-5）：
 * - 内容型 props（startIcon / renderOption / renderValue / emptyText /
 *   emptySearchText / labelTooltip）保留同名，内容可用插槽提供；
 * - `renderOption(option)` / `renderValue(option)` → 作用域插槽
 *   `#option="{option}"` / `#value="{option}"`（插槽优先于 prop）；
 * - 回调 `onChange(value)` → `emit('change', value)` + `update:value`
 *   （支持 `v-model:value`）；
 * - `ref` 转发 → `defineExpose({ el, focus, open, close })`。
 */

import type {
  FieldContainerStyleProps,
  FieldControlStyleProps,
} from '../Field';
import type {SizeValue, XStyle} from '../../utils';
import type {LayerPlacement} from '../Layer';
import type {
  SelectorContent,
  SelectorIcon,
  SelectorOptionData,
  SelectorOptionType,
} from './SelectorOption.types';

export type {
  SelectorOptionData,
  SelectorOptionType,
  SelectorDivider,
  SelectorSection,
} from './SelectorOption.types';

/** 官方 `AdaptivePresentation`：popover / bottom-sheet / adaptive。 */
export type SelectorPresentation = 'popover' | 'bottom-sheet' | 'adaptive';

/** 官方 `SelectorSize`。 */
export type SelectorSize = 'sm' | 'md' | 'lg';

/** 官方 `SelectorVariant`。 */
export type SelectorVariant = 'input' | 'secondary' | 'ghost';

/** 官方 `SelectorStatusType`。 */
export type SelectorStatusType = 'warning' | 'error' | 'success';

/** 官方 `SelectorStatus`。 */
export interface SelectorStatus {
  /**
   * The type of status to display.
   */
  type: SelectorStatusType;
  /**
   * Optional message to display below the input.
   */
  message?: string;
}

/** 官方 FieldStatusPlacement（statusVariant）。 */
export type SelectorStatusPlacement = 'attached' | 'detached' | 'tooltip';

/**
 * 官方 SelectorPropsBase 的 Vue 投影。
 *
 * 官方继承 `FieldInputBaseProps`（containerXstyle/…）并 Omit 掉 onChange/defaultValue。
 */
export interface SelectorPropsBase<
  T extends SelectorOptionType = SelectorOptionType,
>
  extends FieldContainerStyleProps,
    FieldControlStyleProps {
  /**
   * Label text for the selector (always rendered for accessibility).
   */
  label: string;

  onClick?: (event: MouseEvent) => void;
  onFocus?: (event: FocusEvent) => void;
  onKeyDown?: (event: KeyboardEvent) => void;

  /**
   * Whether to visually hide the label (still accessible to screen readers).
   * @default false
   */
  isLabelHidden?: boolean;

  /** Description text displayed between the label and selector. */
  description?: string;

  /** Whether the field is optional. Mutually exclusive with isRequired. @default false */
  isOptional?: boolean;

  /** Whether the field is required. Mutually exclusive with isOptional. @default false */
  isRequired?: boolean;

  /** Whether the selector is disabled. @default false */
  isDisabled?: boolean;

  /**
   * Whether the selector is read-only. The selected value stays visible,
   * focusable, and included in form submission, and retains its combobox
   * identity with `aria-readonly`. The selection surface and editing
   * affordances are removed. `isDisabled` takes precedence.
   * @default false
   */
  isReadOnly?: boolean;

  /**
   * Explains why the selector is disabled (tooltip on hover/focus).
   * 依赖 Tooltip 子系统（未移植）；Vue 版接受该 prop 但不注入浮层，
   * 见 README「已登记偏差」。
   */
  disabledMessage?: string;

  /**
   * The options to display in the selector.
   * Can be strings, objects, dividers, or sections.
   */
  options: T[];

  /** Whether the selector is in a loading state. @default false */
  isLoading?: boolean;

  /** Placeholder text when no value is selected. @default 'Select…' */
  placeholder?: string;

  /** The size of the selector. @default 'md' */
  size?: SelectorSize;

  /**
   * Visual style of the selector trigger.
   * - 'input': bordered input-style trigger for forms
   * - 'secondary': matches the theme's secondary buttons (borderless, neutral fill)
   * - 'ghost': borderless trigger matching ghost buttons
   * @default 'input'
   */
  variant?: SelectorVariant;

  /** Status indicator for the selector. */
  status?: SelectorStatus;

  /**
   * How the status message is placed relative to the input.
   * @default 'attached' for input selectors; 'detached' for secondary/ghost
   */
  statusVariant?: SelectorStatusPlacement;

  /** Width of the field (numbers = px, strings as-is). */
  width?: SizeValue;

  /** Tooltip text for an info icon at the end of the label. */
  labelTooltip?: string;

  /**
   * Icon displayed at the start of the selector trigger. Takes precedence over
   * the selected option's own icon.
   */
  startIcon?: SelectorContent | SelectorIcon;

  /** 自定义选项渲染（也可用 `#option` 作用域插槽）。 */
  renderOption?: (option: SelectorOptionData) => SelectorContent;

  /** 自定义已选值渲染（也可用 `#value` 作用域插槽）。 */
  renderValue?: (option: SelectorOptionData) => SelectorContent;

  /** 选项行选择标记的位置。@default 'end' */
  indicatorPosition?: 'start' | 'end';

  /** 是否提供搜索输入过滤选项。@default false */
  hasSearch?: boolean;

  /** 搜索输入占位文案。@default 'Search…' */
  searchPlaceholder?: string;

  /** 无选项时面板内容。@default 'No options' */
  emptyText?: SelectorContent;

  /** 搜索无结果时面板内容。@default 'No results found' */
  emptySearchText?: SelectorContent;

  /** 浮层放置方位；省略时使用 selector 的「选中项覆盖 trigger」行为。 */
  placement?: LayerPlacement;

  /** 选项列表呈现方式。@default 'popover' */
  presentation?: SelectorPresentation;

  /** 是否初始打开（仅客户端 effect 生效，与官方一致）。@default false */
  isDefaultOpen?: boolean;

  /** 表单提交的 HTML name（渲染隐藏 input）。 */
  htmlName?: string;

  /** Test id。 */
  'data-testid'?: string;

  /** 普通 CSS 属性对象（官方根 xstyle 被 Field 家族禁止；保留以对齐类型面）。 */
  xstyle?: XStyle;
}

/** 官方 SelectorPropsNonClearable。 */
export type SelectorPropsNonClearable<
  T extends SelectorOptionType = SelectorOptionType,
> = SelectorPropsBase<T> & {
  hasClear?: false;
  value?: string;
  onChange?: (value: string) => void;
  changeAction?: (value: string) => void | Promise<void>;
};

/** 官方 SelectorPropsClearable。 */
export type SelectorPropsClearable<
  T extends SelectorOptionType = SelectorOptionType,
> = SelectorPropsBase<T> & {
  /**
   * Whether to show a clear button when a value is selected.
   * When clicked, resets the value to `null` and returns focus to the trigger.
   */
  hasClear: true;
  value: string | null;
  onChange?: (value: string | null) => void;
  changeAction?: (value: string | null) => void | Promise<void>;
};

/** 官方 SelectorProps。 */
export type SelectorProps<T extends SelectorOptionType = SelectorOptionType> =
  SelectorPropsNonClearable<T> | SelectorPropsClearable<T>;

/**
 * `defineProps` 用的扁平 props 形态（官方 SelectorProps 是 union；Vue 编译器
 * 不支持 union 形式的 withDefaults，这里展开 hasClear/value 的可选性，
 * 对外仍导出官方同形的 SelectorProps union）。
 */
export type SelectorResolvedProps<
  T extends SelectorOptionType = SelectorOptionType,
> = SelectorPropsBase<T> & {
  hasClear?: boolean;
  value?: string | null;
  changeAction?: (value: string | null) => void | Promise<void>;
};

/** Selector 抛出的事件（载荷与官方回调一致）。 */
export interface SelectorEmits {
  /** 官方 onChange(value)；受控/非受控都会触发。 */
  (e: 'change', value: string | null): void;
  /** v-model:value 支持。 */
  (e: 'update:value', value: string | null): void;
}

/** Selector 的 expose（官方 ref 转发面）。 */
export interface SelectorHandle {
  /** trigger 按钮元素（官方 ref）。 */
  el: HTMLElement | null;
  /** 打开面板。 */
  open: () => void;
  /** 关闭面板。 */
  close: () => void;
  /** 把焦点交给 trigger。 */
  focus: () => void;
}
