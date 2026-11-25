// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Tokenizer/Tokenizer.tsx（2573 行，类型面）
//           + src/Tokenizer/index.ts + src/Tokenizer/useEndLaneReserve.ts

/**
 * @file Tokenizer.types.ts
 * @input 官方 TokenizerProps / TokenizerChange / TokenizerSize /
 *        TokenizerOverflowBehavior / TokenizerPresentation / TokenizerHandle /
 *        TokenizerStatus(+Type)
 * @output Tokenizer 家族公共类型
 * @position Tokenizer 类型唯一来源；搜索条目/搜索源复用 Typeahead 的公开类型。
 */

import type {VueRef} from '../../composables/useMergedRefs';
import type {Component, VNode} from 'vue';
import type {
  FieldContainerStyleProps,
  FieldControlStyleProps,
  FieldStatusPlacement,
  InputStatus,
  InputStatusType,
} from '../Field';
import type {
  BaseTypeaheadMenu,
  SearchableItem,
  SearchSource,
} from '../Typeahead';
import type {SizeValue, XStyle} from '../../utils';

export type {
  SearchableItem,
  SearchContext,
  SearchSource,
  BaseTypeaheadMenu,
} from '../Typeahead';

/** 内容型 prop（官方 ReactNode）的 Vue 形态。 */
export type TokenizerContent =
  | Component
  | VNode
  | string
  | number
  | boolean
  | null
  | undefined;

/**
 * 变更元数据（官方 `TokenizerChange<T>`）。
 */
export type TokenizerChange<T extends SearchableItem = SearchableItem> =
  | {item: T; type: 'add'}
  | {item: T; type: 'create'}
  | {item: T; type: 'remove'}
  | {type: 'reorder'};

export type TokenizerSize = 'sm' | 'md' | 'lg';

/**
 * token 溢出行为（官方 `TokenizerOverflowBehavior`）。
 * - `'none'`：token 正常换行（默认）。
 * - `'unfocusedInline'`：未聚焦时单行 + “+ N more”，聚焦时就地展开。
 * - `'unfocusedLayer'`：未聚焦时单行 + “+ N more”，聚焦时浮层展开。
 */
export type TokenizerOverflowBehavior =
  | 'none'
  | 'unfocusedInline'
  | 'unfocusedLayer';

/** 呈现方式（官方 `TokenizerPresentation` / AdaptivePresentation）。 */
export type TokenizerPresentation = 'popover' | 'bottom-sheet' | 'adaptive';

/** 官方 `TokenizerStatus`（= Field 的 InputStatus）。 */
export type TokenizerStatus = InputStatus;
/** 官方 `TokenizerStatusType`。 */
export type TokenizerStatusType = InputStatusType;

/** 命令式句柄（官方 `TokenizerHandle`）。 */
export interface TokenizerHandle {
  /** 聚焦输入框（bottom-sheet 呈现时为触发按钮）。 */
  focus(): void;
  /** 失焦。 */
  blur(): void;
  /** 打开菜单；bottom-sheet 呈现忽略。 */
  open(): void;
  /** 关闭菜单；bottom-sheet 呈现忽略。 */
  close(): void;
}

/**
 * 官方 `TokenizerProps<T>` 的 Vue 投影。
 *
 * Vue 机制映射（ADR-5）：
 * - `children` 不适用；`renderItem` / `renderToken` 这类渲染函数保留为 prop，
 *   同时提供同名作用域插槽（插槽优先）：`#item` / `#token` / `#start-icon` /
 *   `#end-content`。
 * - handleRef 支持 Vue ref、回调与可变对象，组件实例也暴露相同句柄。
 * - `startIcon` / `endContent` / `emptySearchText` 可传组件/VNode/文本，也可用插槽。
 * - 受控/非受控：`value`（官方名）或 `tokens`（Vue 别名）提供即受控；
 *   `defaultValue` 提供非受控初值；变更同时发 `update:value` / `update:tokens` /
 *   `change`。
 * - 根样式 props：`container*` 作用于 Field 盒，`control*` 作用于字段盒（同官方）。
 */
export interface TokenizerProps<T extends SearchableItem = SearchableItem>
  extends FieldContainerStyleProps,
    FieldControlStyleProps {
  /** Optional imperative handle for the active presentation. */
  handleRef?: VueRef<TokenizerHandle>;
  /** 无障碍标签（必填）。 */
  label: string;
  /** 视觉隐藏标签。@default false */
  isLabelHidden?: boolean;
  /** 帮助文本。 */
  description?: string;
  /** 必填。@default false */
  isRequired?: boolean;
  /** 选填。@default false */
  isOptional?: boolean;
  /** 校验状态（官方 `InputStatus`）。 */
  status?: TokenizerStatus;
  /**
   * 状态消息相对输入的位置。
   * @default 'attached'
   */
  statusVariant?: FieldStatusPlacement;
  /** 输入起始图标：图标名 / 组件 / VNode。 */
  startIcon?: TokenizerContent;
  /** 字段宽度：数字按 px，字符串原样。 */
  width?: SizeValue;
  /** 标签 tooltip 文本。 */
  labelTooltip?: string;
  /** 搜索源（官方 `SearchSource<T>`）。 */
  searchSource: SearchSource<T>;
  /** 受控选中项（官方 `value`）。 */
  value?: T[];
  /** `value` 的 Vue 别名（受控）；两者同时提供时 `tokens` 优先。 */
  tokens?: T[];
  /** 非受控初始选中项。 */
  defaultValue?: T[];
  /** 表单 name：每个选中项渲染一个隐藏 input（值为 item.id）。 */
  htmlName?: string;
  /** 选中变化回调（官方签名：items + change 元数据）。 */
  onChange?: (items: T[], change: TokenizerChange<T>) => void;
  /** 下拉行渲染函数（默认 TypeaheadItem）。 */
  renderItem?: (item: T) => TokenizerContent;
  /** 选中 token 渲染函数（默认 Token + onRemove）。 */
  renderToken?: (item: T, onRemove: () => void) => TokenizerContent;
  /** 最大选择数。 */
  maxEntries?: number;
  /** 占位文本（无 token 时显示）。 */
  placeholder?: string;
  /** 聚焦即展示结果。@default false */
  hasEntriesOnFocus?: boolean;
  /** 下拉最大条数。@default 10 */
  maxMenuItems?: number;
  /** 下拉固定宽度（px）。 */
  menuWidth?: number;
  /** 触发搜索的最小查询长度。@default 1 */
  minQueryLength?: number;
  /** 无结果文案。@default 'No results found' */
  emptySearchText?: TokenizerContent;
  /** 禁用。@default false */
  isDisabled?: boolean;
  /** 禁用原因（tooltip 表面；Vue 版仅接受 prop 并挂到 aria，见 README）。 */
  disabledMessage?: string;
  /** 显示清除全部按钮。@default false */
  hasClear?: boolean;
  /** 输入行尾部内容（按钮、计数等）。 */
  endContent?: TokenizerContent;
  /** 挂载后自动聚焦。@default false */
  hasAutoFocus?: boolean;
  /** 尺寸。@default 'md' */
  size?: TokenizerSize;
  /**
   * token 溢出行为。
   * @default 'none'
   */
  tokenOverflowBehavior?: TokenizerOverflowBehavior;
  /** 输入后触发搜索的防抖毫秒数。@default 150 */
  debounceMs?: number;
  /** 允许把输入文本创建为新 token。@default false */
  hasCreate?: boolean;
  /** 查询变化回调。 */
  onChangeQuery?: (query: string) => void;
  /** 焦点进入字段（从外部）。 */
  onFocus?: (event: FocusEvent) => void;
  /** 焦点离开字段。 */
  onBlur?: (event: FocusEvent) => void;
  /**
   * 呈现方式。
   * - `'popover'`：inline combobox（所有设备）；
   * - `'bottom-sheet'`：字段盒 trigger + bottom sheet（所有设备）；
   * - `'adaptive'`：紧凑视口 + 粗主指针（手机）用 sheet，否则 inline combobox。
   * 服务端/水合首帧 adaptive 解析为 popover（官方 notCompact）。
   * 见 docs/parity/Tokenizer.md。
   * @default 'adaptive'
   */
  presentation?: TokenizerPresentation;
  /** 菜单形态（转发给 BaseTypeahead）。 */
  menu?: BaseTypeaheadMenu;
  /** 菜单开合回调。 */
  onOpenChange?: (isOpen: boolean) => void;
  /**
   * 键盘回调（内置处理后运行，无法取消内置处理）。
   * 覆盖字段内其它控件（清除按钮、token）的按键；输入框的按键经 BaseTypeahead 转发。
   */
  onKeyDown?: (event: KeyboardEvent) => void;
}
