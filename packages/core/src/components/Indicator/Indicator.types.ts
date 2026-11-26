// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Indicator/types.ts
// + src/Indicator/indicatorRegistry.ts（类型部分）

/**
 * @file Indicator.types.ts
 * @output indicator 家族/状态/尺寸/注册表类型，三个官方 indicator 组件的 props，
 *   以及 Vue 版统一 seam `Indicator.vue` 的 props 类型
 * @position 内部组件 Indicator 的类型基础：状态视觉的类型契约。
 *
 * 官方概念翻译：
 * - **indicator** 是「把组件状态画成一张图」的装饰性视觉（复选框盒、单选圆圈、
 *   选中行的勾）。拥有它的组件保留 input / role / 可访问名 / 焦点 / 键盘行为；
 *   indicator 只负责把 state 画出来。因此它永远 `aria-hidden`，且**不**接收
 *   `aria-*` / `role` / `tabIndex`（官方在 `IndicatorProps` 里显式 Omit）。
 * - **family** 固定了状态空间（单选两项、多选三项），所以 `check` 替换品不会被
 *   要求画 `indeterminate`。
 * - 名字（`check` / `radio` / `checkbox` / `spinner` / `tree-disclosure`）是主题
 *   寻址的单位；`defaultIndicators` 只覆盖 core 三个。
 *
 * Vue 映射（ADR-5）：
 * - 官方 `children?: ReactNode` → 默认插槽（`#default`）。
 * - 官方 `BaseProps<HTMLSpanElement>` 的 `className` / `style` / 原生属性 / `data-*`
 *   → `className` / `xstyle` 声明为 prop，Vue `class` 和 `style` 仍通过 attrs 合并。
 * - 统一 seam 额外提供 `type` 选择视觉种类（check/dash/radio/arrow/checkbox），
 *   供兄弟组件用一处实现替换各自的「内联复刻默认指示器」。
 */

import type {Component} from 'vue';
import type {BaseProps} from '../../BaseProps';
import type {VueRef} from '../../composables/useMergedRefs';
import type {XStyle} from '../../utils';

// =============================================================================
// 家族与状态（逐条对齐官方 types.ts）
// =============================================================================

/**
 * 各 indicator 家族可表达的状态。
 *
 * 单选与多选是两个家族，因为它们的 `aria-checked` 状态空间本来就不同
 * （radio: true|false；checkbox: true|false|mixed）。分开才能让「替换品」被
 * 类型检查：复选框视觉不会出现在只可能传两个状态的位置，radio 也不会被要求
 * 画它没有图的 partial 状态。
 */
export interface IndicatorFamilyMap {
  /** 单个东西被选中了吗？radio，以及选中行上的勾。 */
  singleSelection: 'unchecked' | 'checked';
  /** 这些里哪些被选中了？checkbox，含 partial 状态。 */
  multiSelection: 'unchecked' | 'checked' | 'indeterminate';
  /** 有工作在进行吗？busy indicator 只有一个状态。 */
  activity: 'busy';
  /** 这个分支展开着吗？`aria-expanded` 的两个词。 */
  disclosure: 'collapsed' | 'expanded';
}

export type IndicatorFamily = keyof IndicatorFamilyMap & string;

/** 家族 F 的 indicator 可被要求画出的状态。 */
export type IndicatorState<F extends IndicatorFamily = IndicatorFamily> =
  IndicatorFamilyMap[F];

/** indicator 尺寸刻度 —— 与承载它的输入控件尺寸一致（20px / 24px）。 */
export type IndicatorSize = 'sm' | 'md';

/**
 * indicator 在所在行的哪一端。逻辑方向：`start` 在 LTR 是左边、RTL 是右边。
 * 官方明确它属于「排行的宿主组件」而非 indicator 本身，因此**不在**
 * {@link IndicatorStateProps} 里；Vue 版同此。
 */
export type IndicatorPosition = 'start' | 'end';

// =============================================================================
// 名字与注册表
// =============================================================================

/**
 * 主题可以替换的具名 indicator，每个映射到自己的家族。
 */
export interface IndicatorMap {
  /** 被选中项上的勾 —— 默认是 checkmark。 */
  check: 'singleSelection';
  /** radio 控件的实心圆。 */
  radio: 'singleSelection';
  /** checkbox 控件的盒，含 partial 状态。 */
  checkbox: 'multiSelection';
  /** Spinner 转的那张图。core 没有内置：没有主题条目时 Spinner 自己画环。 */
  spinner: 'activity';
  /** TreeList 分支的开合标记。core 没有内置：没有主题条目时行自己画旋转 chevron。 */
  'tree-disclosure': 'disclosure';
}

export type IndicatorName = keyof IndicatorMap & string;

/** 属于家族 F 的 indicator 名字。 */
export type IndicatorNameOfFamily<F extends IndicatorFamily> = {
  [N in IndicatorName]: IndicatorMap[N] extends F ? N : never;
}[IndicatorName];

/** Astryx 自带默认实现的 indicator 名字（官方 `CoreIndicatorName`）。 */
export type CoreIndicatorName = 'check' | 'checkbox' | 'radio';

/**
 * 一个 indicator 组件。Vue 侧就是组件本身；每个家族的状态空间由
 * {@link IndicatorStateProps} 约束（见三个官方组件的 props 类型）。
 */
export type IndicatorComponent<F extends IndicatorFamily = IndicatorFamily> =
  Component<IndicatorStateProps<F>>;

/**
 * 主题提供的 indicator 覆写，按名字寻址。
 * 官方用 family 检查每个条目接受的 state 空间；Vue 版以三个官方组件的 props
 * 类型承载同一约束，注册表本身保持开放（`spinner` / `tree-disclosure` 也可登记）。
 */
export type IndicatorRegistry = {
  [N in IndicatorName]?: IndicatorComponent<IndicatorMap[N]>;
};

/** 携带 indicator 覆写的主题来源形状（官方 `DefinedTheme` 的结构子集）。 */
export interface IndicatorThemeSource {
  readonly name?: string;
  readonly indicators?: IndicatorRegistry;
}

/**
 * 主题来源：主题对象（官方 `DefinedTheme` 结构上兼容）或已注册主题的名字。
 */
export type IndicatorRegistrySource =
  | IndicatorThemeSource
  | string
  | null
  | undefined;

// =============================================================================
// Props（官方 IndicatorProps 的 Vue 映射）
// =============================================================================

/**
 * 每个 indicator 都接受的 props（官方 `IndicatorProps<F>` 的 Vue 等价物）。
 *
 * 装饰性契约：宿主组件保留 role / 焦点 / 键盘 / 状态；indicator 只把 state
 * 画成图。因此类型里**不**包含 `aria-*` / `role` / `tabIndex`：把 indicator
 * 解除隐藏会让它和拥有可访问名的控件一起被播报（同一件事说两遍）。
 * Vue 的 attrs 透传无法在类型层拦下 `aria-*`，组件在渲染时把
 * `aria-hidden="true"` 放到 attrs 之后，保证它始终是装饰性的。
 *
 * 交互态（hover/focus）不是 prop：它通过宿主在祖先上打的
 * `data-astryx-indicator-scope` 标记走 CSS（见 README 接入指引），
 * 避免把布尔值穿过组件树。
 */
export interface IndicatorStateProps<
  F extends IndicatorFamily = IndicatorFamily,
> extends /* @vue-ignore */ Omit<BaseProps<HTMLSpanElement>, 'aria-hidden' | 'role' | 'aria-label' | 'aria-labelledby' | 'tabindex' | 'tabIndex'> {
  /** Receives the native indicator span when present. */
  elementRef?: VueRef<HTMLSpanElement>;
  /** 要画的状态。状态空间由家族固定。 */
  state: IndicatorState<F>;
  /**
   * 控件尺寸。
   * @default 'md'
   */
  size?: IndicatorSize;
  /**
   * 拥有它的控件是否禁用。纯视觉；真正的 disabled 语义仍由宿主负责。
   * @default false
   */
  isDisabled?: boolean;
  className?: string;
  /**
   * 布局自定义样式（官方 StyleXStyles）。Vue 版接受普通 CSS 属性对象/数组，
   * 合并进根元素内联样式（ADR-5）。
   */
  xstyle?: XStyle;
}

/** 官方 `IndicatorProps<'multiSelection'>`（CheckboxIndicator）。 */
export type CheckboxIndicatorProps = IndicatorStateProps<'multiSelection'>;

/** 官方 `IndicatorProps<'singleSelection'>`（RadioIndicator）。 */
export type RadioIndicatorProps = IndicatorStateProps<'singleSelection'>;

/** 官方 `IndicatorProps<'singleSelection'>`（CheckIndicator）。 */
export type CheckIndicatorProps = IndicatorStateProps<'singleSelection'>;

// =============================================================================
// 统一 seam（Indicator.vue，Vue 版内部 API，不承诺与官方组件一一对应）
// =============================================================================

/**
 * 统一 indicator seasm 的视觉种类：
 * - `checkbox`：方盒 chrome + 勾 / 不确定横杠（官方 CheckboxIndicator）；
 * - `dash`：`checkbox` 的不确定态快捷方式（方盒 + 横杠）；
 * - `check`：只有勾（官方 CheckIndicator，未选中不画任何东西）；
 * - `radio`：圆圈 chrome + 实心点（官方 RadioIndicator）；
 * - `arrow`：开合箭头（官方 `tree-disclosure` 无内置时的 chevron 等价物）。
 *
 * 官方把三种默认 visual 拆成三个组件、由名字注册表分发；Vue 版在这个目录里
 * 同时保留三个官方形状的 SFC（供 parity 与逐项对齐）与这个统一入口（供兄弟
 * 组件做「一处替换」）。
 */
export type IndicatorType = 'checkbox' | 'check' | 'dash' | 'radio' | 'arrow';

/**
 * 统一 seam 的 props。
 *
 * `state` 是家族状态的并集：`checkbox` 接受
 * `unchecked | checked | indeterminate`，`check` / `radio` 接受
 * `unchecked | checked`，`arrow` 接受 `collapsed | expanded`（其余值忽略）。
 */
export interface IndicatorProps {
  /**
   * 视觉种类。
   * @default 'check'
   */
  type?: IndicatorType;
  /**
   * 要画的状态。
   * @default 'unchecked'
   */
  state?: IndicatorState;
  /**
   * 控件尺寸。
   * @default 'md'
   */
  size?: IndicatorSize;
  /**
   * 拥有它的控件是否禁用。纯视觉。
   * @default false
   */
  isDisabled?: boolean;
  /**
   * 布局自定义样式，合并进根元素内联样式。
   * 对 `arrow` 会合并到图标元素上。
   */
  xstyle?: XStyle;
}
