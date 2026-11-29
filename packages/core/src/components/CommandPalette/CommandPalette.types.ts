// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/CommandPalette/*.tsx（类型部分）

/**
 * @file CommandPalette.types.ts
 * @input 无（纯类型）
 * @output CommandPalette 全家桶的公共类型：CommandPaletteProps /
 *   CommandPaletteInputProps / CommandPaletteListProps / CommandPaletteItemProps /
 *   CommandPaletteGroupProps / CommandPaletteFooterProps / CommandPaletteEmptyProps /
 *   CommandPaletteContextValue
 * @position 组件目录唯一类型来源；与官方 `.d.ts` 逐条对齐（ADR-5）。
 *
 * Vue 映射：
 * - React `children` / ReactNode props → 插槽优先，保留同名 props 作为
 *   parity fixtures 与字符串内容的回退；
 * - `renderItem(item, isSelected)` 保留函数 prop（React 迁移可直接沿用），
 *   另提供同名作用域插槽 `item`（槽参数 `{item, isSelected}`）；
 * - `onOpenChange` / `onValueChange` → `emit('openChange')` / `emit('valueChange')`，
 *   同时提供 `update:isOpen` / `update:value` 支持 v-model；
 * - 原生 DOM props（className、style、id、data 属性、aria 属性、原生事件）走 Vue attrs 透传。
 */

import type {Component, CSSProperties, VNodeChild} from 'vue';
import type {SizeValue, XStyle} from '../../utils';
import type {SearchableItem, SearchSource} from '../Typeahead';

/** 官方 `CommandPalette` 的 `searchSource` 泛型条目。 */
export type CommandPaletteItem = SearchableItem;

/**
 * `CommandPaletteContext` 的 Vue 形态。
 *
 * 官方是 React Context 值对象；Vue 版用 `provide/inject`（ADR-5），字段名、
 * 语义与官方逐条一致。动态字段在 provide 的对象上以 getter 暴露，读取时
 * 自动建立响应式依赖（子组件模板/computed 内读取即可）。
 */
export interface CommandPaletteContextValue {
  /** 当前搜索词（乐观值：随按键立即更新）。 */
  readonly search: string;
  /** 更新搜索词。 */
  setSearch: (search: string) => void;
  /** 当前选中值（picker 模式）。 */
  readonly value: string;
  /** 更新选中值。 */
  setValue: (value: string) => void;
  /** ARIA 用的 id 前缀（listbox id）。 */
  readonly listId: string;
  /** useCombobox 的索引高亮。-1 = 无。 */
  readonly highlightedIndex: number;
  /** 更新高亮索引。 */
  setHighlightedIndex: (index: number) => void;
  /** 按扁平索引取条目的 DOM id。 */
  getItemId: (index: number) => string;
  /** 可选中条目（按 DOM 顺序，分组/过滤之后）。 */
  readonly selectableItems: {value: string; label?: string; disabled?: boolean}[];
  /** 当前搜索结果条目（带类型）。 */
  readonly searchResults: SearchableItem[];
  /** 按 value 选中并关闭。 */
  selectItem: (value: string) => void;
  /** useCombobox 的键盘处理器——挂在输入框上。 */
  onKeyDown: (e: KeyboardEvent) => void;
  /** 关闭命令面板。 */
  onClose: () => void;
  /** 面板是否打开（用于 aria-expanded）。 */
  readonly isOpen: boolean;
  /** 是否有异步搜索在进行中。 */
  readonly isBusy: boolean;
}

/** 官方 `CommandPaletteProps` 的 Vue 映射。 */
export interface CommandPaletteProps<T extends SearchableItem = SearchableItem> {
  /** 命令面板是否打开（必填，受控）。 */
  isOpen: boolean;
  /** Requests a change to the controlled open state. */
  onOpenChange?: (isOpen: boolean) => void;

  /**
   * 以内联方式渲染（无模态行为）。会禁用输入框自动聚焦与首屏高亮项自动滚动。
   * 仅用于文档预览 / showcase。
   * @default false
   */
  isInline?: boolean;

  /**
   * 提供条目的搜索源：实现 `search(query)` 与 `bootstrap()`，与 Typeahead 的
   * `searchSource` 同一接口。静态列表用 `createStaticSource`。
   * 打开期间传入新的 source 会用当前查询重新执行。
   */
  searchSource: SearchSource<T>;

  /**
   * 搜索输入框插槽。默认 `<CommandPaletteInput />`。
   * Vue 推荐 `<template #input>`；同名 prop 作为字符串/节点回退。
   * @default <CommandPaletteInput />
   */
  input?: VNodeChild | Component;

  /**
   * 底部插槽。默认 `<CommandPaletteFooter />`（键盘提示）。
   * @default <CommandPaletteFooter />
   */
  footer?: VNodeChild | Component;

  /**
   * 逐项渲染函数：接收条目与是否当前选中。返回非交互的展示内容
   * （按钮/链接不能嵌在 option 里）。`auxiliaryData.group` 的自动分组保持。
   * 省略时渲染条目的 `label` 文本。
   */
  renderItem?: (item: T, isSelected: boolean) => VNodeChild | Component;

  /**
   * 搜索无结果时的内容。默认 `'No results'`。
   * @default 'No results'
   */
  emptySearchText?: VNodeChild | Component;

  /**
   * 无搜索词且 `bootstrap()` 无结果时的内容。默认 `'Type to search'`。
   * @default 'Type to search'
   */
  emptyBootstrapText?: VNodeChild | Component;

  /** 受控选中值（picker 模式）。 */
  value?: string;

  /** 选中值变化时触发（`emit('valueChange')`）。 */
  onValueChange?: (value: string) => void;

  /**
   * 命令面板对话框的无障碍名称。
   * @default 'Command palette'
   */
  label?: string;

  /**
   * 对话框宽度；数字按 px。
   * @default 640
   */
  width?: SizeValue;

  /**
   * 对话框最大高度；数字按 px。
   * @default 480
   */
  maxHeight?: SizeValue;

  /** 普通 CSS 属性对象，合并进根元素内联样式（ADR-5）。 */
  xstyle?: XStyle;

  /** 迁移别名：React 的 className → Vue 的 class。 */
  className?: string;

  /** 根元素内联样式。 */
  style?: CSSProperties;
}

/** 官方 `CommandPaletteInputProps` 的 Vue 映射。 */
export interface CommandPaletteInputProps {
  /** 当前搜索值；在 CommandPalette 内省略时从 context 读取。 */
  value?: string;

  /** 搜索值变化回调；在 CommandPalette 内省略时写回 context。 */
  onValueChange?: (value: string) => void;

  /**
   * 输入框占位文案。
   * @default 'Search…'
   */
  placeholder?: string;

  /**
   * 查询字段的无障碍名称（屏幕阅读器播报；占位文案永远不是字段名）。
   * @default 'Search commands'
   */
  label?: string;

  /**
   * 挂载时是否自动聚焦。
   * @default true
   */
  hasAutoFocus?: boolean;

  /**
   * 输入框尾部内容（清空按钮、快捷键等）：Vue 推荐 `#endContent` 插槽；
   * 字符串/数字也可直接作为 prop 传入。忙碌时的 Spinner 出现在它前面，
   * 间距 4px。
   */
  endContent?: VNodeChild;

  /** 输入框原生 change 回调（React `onChange` 语义）。 */
  onChange?: (event: Event) => void;

  /** 输入框原生 keydown 回调（官方 `onKeyDown` prop）。 */
  onKeyDown?: (event: KeyboardEvent) => void;

  /** 输入框原生 focus 回调。 */
  onFocus?: (event: FocusEvent) => void;

  /** 输入框原生 blur 回调。 */
  onBlur?: (event: FocusEvent) => void;

  /** 普通 CSS 属性对象，合并进**包裹元素**内联样式（ADR-5）。 */
  xstyle?: XStyle;

  /** 迁移别名：React 的 className → Vue 的 class（作用于包裹元素）。 */
  className?: string;

  /** 包裹元素内联样式。 */
  style?: CSSProperties;
}

/** 官方 `CommandPaletteListProps` 的 Vue 映射。 */
export interface CommandPaletteListProps {
  /** 命令面板条目、分组、空态等。默认插槽。 */
  children?: VNodeChild;

  /**
   * listbox 的无障碍名称。
   * @default 'Commands'
   */
  label?: string;

  /** 普通 CSS 属性对象，合并进根元素内联样式（ADR-5）。 */
  xstyle?: XStyle;

  /** 迁移别名：React 的 className → Vue 的 class。 */
  className?: string;

  /** 根元素内联样式。 */
  style?: CSSProperties;
}

/** 官方 `CommandPaletteItemProps` 的 Vue 映射。 */
export interface CommandPaletteItemProps {
  /** 唯一值，用于识别与选中。 */
  value: string;

  /**
   * 指针激活后触发。
   * CommandPalette 内的键盘选中通过根组件的 `onValueChange` 上报。
   */
  onSelect?: (value: string) => void;

  /**
   * 是否视觉高亮（键盘焦点）。在 CommandPalette 内省略时从 context 推导。
   * @default false
   */
  isHighlighted?: boolean;

  /**
   * 是否当前选中（picker 模式）。在 CommandPalette 内省略时从面板 value 推导。
   * @default false
   */
  isSelected?: boolean;

  /**
   * 是否禁用。
   * @default false
   */
  isDisabled?: boolean;

  /** 非交互条目内容：标签、图标、描述、快捷键等。默认插槽。 */
  children?: VNodeChild;

  /** 普通 CSS 属性对象，合并进根元素内联样式（ADR-5）。 */
  xstyle?: XStyle;

  /** 迁移别名：React 的 className → Vue 的 class。 */
  className?: string;

  /** 根元素内联样式。 */
  style?: CSSProperties;

  /** 根元素 id（standalone 时使用；在 CommandPalette 内由扁平索引生成）。 */
  id?: string;
}

/** 官方 `CommandPaletteGroupProps` 的 Vue 映射。 */
export interface CommandPaletteGroupProps {
  /** 分组标题文本。 */
  heading: string;

  /** 组内条目。默认插槽。 */
  children?: VNodeChild;

  /** 普通 CSS 属性对象，合并进根元素内联样式（ADR-5）。 */
  xstyle?: XStyle;

  /** 迁移别名：React 的 className → Vue 的 class。 */
  className?: string;

  /** 根元素内联样式。 */
  style?: CSSProperties;
}

/** 官方 `CommandPaletteFooterProps` 的 Vue 映射。 */
export interface CommandPaletteFooterProps {
  /**
   * 底部内容。提供时替换默认快捷键提示；自定义内容继承 footer 字体
   * （supporting/12px、secondary 色）。省略时渲染 Kbd 键盘提示。
   */
  children?: VNodeChild;

  /** 普通 CSS 属性对象，合并进根元素内联样式（ADR-5）。 */
  xstyle?: XStyle;

  /** 迁移别名：React 的 className → Vue 的 class。 */
  className?: string;

  /** 根元素内联样式。 */
  style?: CSSProperties;
}

/** 官方 `CommandPaletteEmptyProps` 的 Vue 映射。 */
export interface CommandPaletteEmptyProps {
  /** 展示的消息或内容。默认插槽 / `children` prop。 */
  children?: VNodeChild;

  /** 普通 CSS 属性对象，合并进根元素内联样式（ADR-5）。 */
  xstyle?: XStyle;

  /** 迁移别名：React 的 className → Vue 的 class。 */
  className?: string;

  /** 根元素内联样式。 */
  style?: CSSProperties;
}

/** 可选择条目的扁平结构（`defineExpose` 的 `selectableItems` 元素类型）。 */
export interface CommandPaletteSelectableItem {
  value: string;
  label?: string;
  disabled?: boolean;
}
