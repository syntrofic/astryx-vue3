// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Resizable/{useResizable,ResizeHandle}.ts(x)（类型部分）

/**
 * @file Resizable.types.ts
 * @input —
 * @output 官方 `Resizable/index.ts` 导出的全部类型：`ResizableSize` /
 *   `ResizablePercentSize`（见 utils）、`ResizableRegion` /
 *   `ResizableRegionConfig` / `ResizableProps` / `ResizableConfig` /
 *   `UseResizableSingleConfig` / `UseResizableMultiConfig`，以及
 *   `ResizeHandleProps` / `PillPlacement` / `ResizableDirection`
 * @position Resizable 子系统的类型面；与官方 `.d.ts` 逐条对齐。
 */

import type {Ref, VNodeChild} from 'vue';
import type {BaseProps} from '../../BaseProps';
import type {VueRef} from '../../composables/useMergedRefs';
import type {SizeValue, XStyle} from '../../utils';
import type {ResizableSize} from './Resizable.utils';

/** 区域沿哪个轴调整。@default 'horizontal' */
export type ResizableDirection = 'horizontal' | 'vertical';

/** 滚动条方向（官方 resizablePane 的 `LayoutEdge` 子集，此处仅类型占位）。 */
export type LayoutEdge = 'inline-start' | 'inline-end' | 'block-start' | 'block-end';

/** 最小尺寸配置。 */
export interface ResizableMinConfig {
  minSize?: ResizableSize;
}

/** 最大尺寸配置。 */
export interface ResizableMaxConfig {
  maxSize?: ResizableSize;
}

export interface ResizableRegionSizing {
  /**
   * 初始尺寸。数字 / 精确 `Npx` 是像素，精确 `N%` 是基数的份额，
   * 结构化 percent 形态再加恰好一个像素下限或上限。公开类型保留已发布的
   * `SizeValue`（`number | string`），因此字符串的运行时校验是权威。
   */
  defaultSize?: ResizableSize | SizeValue;
  /** 该区域能否折叠到 0。@default false */
  collapsible?: boolean;
  /** 低于这个像素尺寸时，抬升或按键步进会折叠区域。@default 40 */
  collapsedSize?: number;
  /** 拖拽时要吸附的像素值。 */
  snaps?: number[];
  /** 级联优先级——数字越小越先收缩（官方 0.7.17 声明但未在 Core 消费）。 */
  shrinkOrder?: number;
}

export type ResizableRegionConfig = ResizableRegionSizing &
  ResizableMinConfig &
  ResizableMaxConfig;

/** 集成内建 resize 的组件（如 SideNav `resizable`）共享的配置形状。 */
export interface ResizableConfig {
  /** 初始宽度（px）。@default 260 */
  defaultWidth?: number;
  /** 最小宽度（px）。@default 180 */
  minWidth?: number;
  /** 最大宽度（px）。@default 480 */
  maxWidth?: number;
  /** 宽度与折叠状态的 localStorage key。 */
  autoSaveId?: string;
  /** 宽度变化（拖拽结束）时调用。 */
  onWidthChange?: (width: number) => void;
  /** 初始折叠（非受控）。持久化条目优先。 */
  defaultIsCollapsed?: boolean;
  /** 受控折叠状态。配 `onCollapseChange`。 */
  isCollapsed?: boolean;
  /** 每次折叠状态变化调用一次。 */
  onCollapseChange?: (isCollapsed: boolean) => void;
}

/** 百分比基数元素：官方 `RefObject<HTMLElement | null>`；Vue 版也接受 `Ref`。 */
export type ContainerRefLike =
  | {readonly current: HTMLElement | null}
  | Ref<HTMLElement | null>;

export interface UseResizableSingleOptions {
  /**
   * 百分比作为其份额的元素。调用方拥有：只有调用方知道预期的布局容器。
   * 省略时百分比回到已发布的视口基数。传 Vue `Ref` 或官方 `{current}` 对象。
   */
  containerRef?: ContainerRefLike;
  /** 区域沿哪个轴调整。必须与 `ResizeHandle` 的 `direction` 一致。@default 'horizontal' */
  direction?: ResizableDirection;
  /** localStorage 持久化的唯一 key。 */
  autoSaveId?: string;
  /** 初始折叠状态（非受控）。持久化条目优先；仅 `collapsible` 时生效。 */
  defaultIsCollapsed?: boolean;
  /** 受控折叠状态。 */
  isCollapsed?: boolean;
  /** 拖拽中尺寸变化时调用。 */
  onSizeChange?: (size: number) => void;
  /** 每次折叠状态变化调用一次。 */
  onCollapseChange?: (isCollapsed: boolean) => void;
}

export type UseResizableSingleConfig = ResizableRegionConfig &
  UseResizableSingleOptions;

export interface UseResizableMultiConfig {
  /** 所有区域共享的布局方向。@default 'horizontal' */
  direction?: ResizableDirection;
  /** 所有区域共享的百分比基数容器。 */
  containerRef?: ContainerRefLike;
  /** 命名区域配置。 */
  regions: Record<string, ResizableRegionConfig>;
  /** localStorage 持久化的唯一 key。 */
  autoSaveId?: string;
}

/** `useResizable()` 返回的一个区域。 */
export interface ResizableRegion {
  /** 当前像素尺寸。 */
  readonly size: number;
  /** 区域当前是否折叠。 */
  readonly isCollapsed: boolean;
  /** 折叠区域（若 collapsible）。 */
  collapse: () => void;
  /** 从折叠状态展开。 */
  expand: () => void;
  /** 调整到指定像素值。 */
  resize: (size: number) => void;
  /** 传给组件的 `resizable` prop 或 `ResizeHandle`。 */
  props: ResizableProps;
}

export interface ResizableProps {
  _size: number;
  _isCollapsed: boolean;
  _onResizeStart: () => void;
  _onResizeMove: (delta: number) => void;
  _onResizeEnd: () => void;
  /**
   * 手势未完成地结束（pointercancel、丢失捕获、拖拽中卸载）。与
   * `_onResizeEnd` 分开：取消的拖拽刻意不报告 resize end（官方 #5297），
   * 但必须释放手势持有的东西。
   */
  _onResizeCancel?: () => void;
  _minSizePx: number;
  _maxSizePx: number;
  _snaps: number[];
  _collapsedSize: number;
  /** 区域是否支持折叠。 */
  _collapsible: boolean;
  /** hook 的轴，供 handle 提示方向不一致；省略 = 没有轴可比较。 */
  _direction?: ResizableDirection;
  _isResizableProps: true;
}

/** 手柄 pill 的放置侧。 */
export type PillPlacement = 'start' | 'end' | 'center' | 'auto';

export interface ResizeHandleProps extends Omit<BaseProps<HTMLDivElement>, 'style'> {
  /** Native separator element ref. */
  elementRef?: VueRef<HTMLDivElement>;
  /**
   * 布局方向——决定光标与指示器朝向。@default 'horizontal'
   */
  direction?: 'horizontal' | 'vertical';
  /**
   * 定位模式。`'inline'`（默认）把手柄放进兄弟 flex 流；
   * `'overlay'` 用绝对定位让手柄落在父面板边界内（父级 `overflow: clip` 时有用）。
   * @default 'inline'
   */
  position?: 'inline' | 'overlay';
  /** 反转拖拽方向。手柄控制末端/右侧/底部面板时使用。@default false */
  isReversed?: boolean;
  /** 手柄是否可交互。@default false */
  isDisabled?: boolean;
  /** 显示 1px 分隔线（线即手柄）。overlay 模式忽略。@default false */
  hasDivider?: boolean;
  /** 静止时显示 pill 抓握指示器。@default true */
  isAlwaysVisible?: boolean;
  /** 分隔线哪一侧放 pill（`start`/`end`/`center`/`auto`）。@default 'auto' */
  pillPlacement?: PillPlacement;
  /** 分隔符的可访问名。@default 'Resize handle' */
  label?: string;
  /** `useResizable()` 的输出，或它的 `props`。 */
  resizable?: ResizableRegion | ResizableProps;
  /** 自定义手柄内容（默认插槽）。覆盖默认 pill。 */
  children?: VNodeChild;
  /** 布局自定义（官方 StyleXStyles → CSS 对象/数组，ADR-5）。 */
  xstyle?: XStyle;
}
