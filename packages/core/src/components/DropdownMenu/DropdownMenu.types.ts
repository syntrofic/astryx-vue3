// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DropdownMenu/DropdownMenu.tsx（类型部分）+ index.ts

/**
 * @file DropdownMenu.types.ts
 * @input 无
 * @output DropdownMenu 的类型面：DropdownMenuProps / DropdownMenuOption 数据模型 /
 *   DropdownMenuTriggerProps / DropdownMenuPresentation / DropdownMenuButtonProps
 * @position DropdownMenu 家族类型入口；与官方 .d.ts 对齐（内容型 ReactNode →
 *   prop 或插槽，见 README）。
 */

import type {VNodeChild} from 'vue';
import type {VueRef} from '../../composables/useMergedRefs';
import type {XStyle} from '../../utils';
import type {LayerAlignment, LayerPlacement} from '../Layer';
import type {ButtonContent, ButtonProps} from '../Button';
import type {MenuItemIcon} from './DropdownMenuItem.types';

/** 官方 `AdaptivePresentation`（BottomSheet 自适应呈现）。 */
export type DropdownMenuPresentation = 'popover' | 'bottom-sheet' | 'adaptive';

/**
 * 数据模式下一行的形状（官方 `DropdownMenuItemData`）。
 *
 * 行的字段来自 `DropdownMenuItemProps` —— 数据模式就是渲染 `DropdownMenuItem`，
 * 两种 API 描述同一件事，不得漂移。`id` 是行的稳定身份（React key），
 * `items` 有值时该行变成子菜单。
 */
export interface DropdownMenuItemData {
  /** 行的稳定身份（列表 key）。省略时按位置 key。 */
  id?: string;
  /** 主标签内容。 */
  label: VNodeChild;
  /** 标签前的图标。 */
  icon?: MenuItemIcon;
  /** 选中回调。 */
  onClick?: (event: MouseEvent) => void;
  /** 是否禁用。 */
  isDisabled?: boolean;
  /** 视觉变体。 */
  variant?: 'default' | 'destructive';
  /** 次要描述。 */
  description?: VNodeChild;
  /** 行尾内容。 */
  endContent?: VNodeChild;
  /** 激活后是否关闭菜单。 */
  hasCloseOnSelect?: boolean;
  /** 链接地址（有地址时行是 `<a>`）。 */
  href?: string;
  /** 链接 target。 */
  target?: '_blank' | '_self';
  /** 链接 rel。 */
  rel?: string;
  /** 嵌套子菜单项：有值时该行成为子菜单。 */
  items?: DropdownMenuOption[];
}

/** 数据模式下的分隔行（官方 `DropdownMenuDividerData`）。 */
export interface DropdownMenuDividerData {
  type: 'divider';
}

/** 数据模式下的分组（官方 `DropdownMenuSection`）。 */
export interface DropdownMenuSection {
  type: 'section';
  /** 组的稳定身份（列表 key）。 */
  id?: string;
  /** 组标题。 */
  title?: string;
  items: DropdownMenuItemData[];
}

/** 数据模式的菜单项联合（官方 `DropdownMenuOption`）。 */
export type DropdownMenuOption =
  | DropdownMenuItemData
  | DropdownMenuDividerData
  | DropdownMenuSection;

/** trigger 使用设计系统 Button 时的 props（官方 `DropdownMenuButtonProps`）。 */
export type DropdownMenuButtonProps = Omit<ButtonProps, 'onClick'> & {
  /**
   * 官方 `ButtonProps.children`：在嵌套的 `button` 配置对象里没有插槽可投影，
   * 因此保留为内容 prop；直接渲染 `<Button>` 时仍使用默认插槽（ADR-5）。
   */
  children?: ButtonContent;
  /**
   * 官方 `ButtonProps.ref`：菜单把它和自己的 trigger ref 合并
   * （官方 `useMergedRefs(buttonRef, modality.ref, button.ref)` /
   * popover 路径的 `buttonTriggerRef`），调用方因此拿到渲染出的
   * `<button>` 元素。`button` 是嵌套配置对象而不是模板 vnode，`ref`
   * 在 Vue 里只是普通键，不涉及模板 ref 语义，沿用官方同名 prop；
   * 值接受 Vue `Ref` / 回调 ref / React 风格 `{current}` 对象（`VueRef`）。
   */
  ref?: VueRef<HTMLButtonElement>;
};

/**
 * `renderTrigger` 收到的 props（官方 `DropdownMenuTriggerProps`）：按下模型、
 * 键盘打开、click 切换与 ARIA 连线。Vue 版同样通过作用域插槽提供。
 */
export interface DropdownMenuTriggerProps {
  /** 把控件挂成菜单的锚点与焦点返回目标。 */
  ref: (element: HTMLElement | null) => void;
  /** 菜单用 `aria-labelledby` 指向它。 */
  id: string;
  /** 点击切换。 */
  onClick: (event: MouseEvent) => void;
  /** 捕获阶段：阻止来自按下打开的浏览器的 popover 切换。 */
  onClickCapture: (event: MouseEvent) => void;
  /** 按下（鼠标按下即打开 / 手指长按打开）。 */
  onPointerDown: (event: PointerEvent) => void;
  /** 右键（长按的手指在支持 contextmenu 的浏览器里走这里）。 */
  onContextMenu: (event: MouseEvent) => void;
  /** 键盘打开（Enter / Space / ArrowDown / ArrowUp）。 */
  onKeyDown: (event: KeyboardEvent) => void;
  /** 聚焦钩子。 */
  onFocus: (event: FocusEvent) => void;
  'aria-haspopup': 'menu' | 'dialog';
  'aria-expanded': boolean;
  'aria-controls': string;
}

export interface DropdownMenuBaseProps {
  /**
   * 作为 trigger 的设计系统按钮。与 `#trigger` 作用域插槽（官方 renderTrigger）
   * 互斥。
   */
  button?: DropdownMenuButtonProps;
  /**
   * 渲染菜单挂靠的控件（图标按钮、chip、头像、列表行）。Vue 版用
   * `#trigger="triggerProps"` 作用域插槽表达（官方 `renderTrigger`）。
   * 与 `button` 互斥，插槽优先。
   */
  renderTrigger?: (props: DropdownMenuTriggerProps) => VNodeChild;
  /** 受控打开状态；提供即受控（配合 `update:menuOpen` / `openChange`）。 */
  isMenuOpen?: boolean;
  /** 打开状态变化回调（官方 `onOpenChange`）。 */
  onOpenChange?: (isOpen: boolean) => void;
  /**
   * 最小 popover 宽度；菜单可为内容变宽，但会被视口空间封顶。
   * 默认取 trigger 宽度。bottom-sheet 呈现忽略它。
   */
  menuWidth?: number | string;
  /** 菜单最大高度（px），为必须容纳行数的菜单抬高默认 300px 上限。 */
  menuMaxHeight?: number;
  /** trigger 被点击时回调（打开/关闭都算）。 */
  onClick?: () => void;
  /** trigger 上是否显示 chevron。 @default true */
  hasChevron?: boolean;
  /** 相对 trigger 的方位。 @default 'below' */
  placement?: LayerPlacement;
  /** 沿方位轴的对齐。 @default 'start' */
  alignment?: LayerAlignment;
  /**
   * 菜单行之外、菜单上方的自定义内容（筛选框、开关）。菜单本身只装行。
   */
  header?: VNodeChild;
  /** 菜单行之外、菜单下方的内容（如 "Create" 按钮）。 */
  footer?: VNodeChild;
  /** 普通 CSS 属性对象/数组，合并到菜单元素内联样式。 */
  xstyle?: XStyle;
  /** 迁移别名（官方 className，作用于菜单元素）。 */
  className?: string;
  /** 测试 id（作用于 trigger）。 */
  'data-testid'?: string;
}

export type DropdownMenuProps = DropdownMenuBaseProps & (
  | {items: DropdownMenuOption[]; presentation?: DropdownMenuPresentation; children?: undefined}
  | {items?: undefined; presentation?: 'popover'; children?: VNodeChild}
);
