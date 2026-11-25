// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Resizable/{resizableModel.ts,separatorAttributes.ts}

/**
 * @file Resizable.model.ts
 * @input 尺寸值（像素、`Npx`、`N%`、`pixel()`、`percent()`）、基数、边界、
 *   吸附点、存储 key
 * @output 尺寸解析/按基数解析、夹取与吸附、持久化、百分比基数的内容盒测量；
 *   separator ARIA 属性；useResizable → ResizeHandle 的内部通道（WeakMap）
 * @position useResizable / ResizeHandle 共享；无 React、导入时无 DOM 工作。
 */

import type {DevWarnings} from '../../composables';
import {devWarn} from '../../composables';
import type {ResizableProps, ResizableRegion} from './Resizable.types';
import type {PixelWidth, ResizableSize} from './Resizable.utils';

export type {ResizableDirection} from './Resizable.types';
import type {ResizableDirection} from './Resizable.types';

export const DEFAULT_MIN = 50;
export const DEFAULT_COLLAPSED_SIZE = 40;
export const STORAGE_PREFIX = 'astryx-resizable:';

export function clampSize(
  size: number,
  min: number,
  max: number,
  snaps: number[],
): number {
  const clamped = Math.min(max, Math.max(min, size));

  // 定义了吸附点时总是吸附到最近的一个：没有中间位置，面板只能停在吸附值上。
  if (snaps.length > 0) {
    let nearest = snaps[0]!;
    let nearestDist = Math.abs(clamped - nearest);
    for (let i = 1; i < snaps.length; i++) {
      const dist = Math.abs(clamped - snaps[i]!);
      if (dist < nearestDist) {
        nearest = snaps[i]!;
        nearestDist = dist;
      }
    }
    return Math.min(max, Math.max(min, nearest));
  }

  return clamped;
}

export interface PersistedResizableState {
  /** 展开尺寸（px），条目没有可用尺寸时为 null。 */
  size: number | null;
  /** 写入时的折叠状态，或 null（条目早于折叠持久化）。 */
  isCollapsed: boolean | null;
}

/**
 * 读取持久化条目。存储里有三种格式：
 * - `{size, isCollapsed}`——当前格式；`size` 是展开尺寸；
 * - 非零普通数字——只记录宽度的旧条目，`isCollapsed` 为 null（未知）；
 * - 普通 `0`——旧折叠写入，读作「折叠、无保存尺寸」。
 */
export function loadPersistedState(
  key: string,
): PersistedResizableState | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key);
    if (raw == null) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === 'number') {
      if (!Number.isFinite(parsed)) {
        return null;
      }
      return parsed === 0
        ? {size: null, isCollapsed: true}
        : {size: parsed, isCollapsed: null};
    }
    if (typeof parsed === 'object' && parsed != null) {
      const {size, isCollapsed} = parsed as {
        size?: unknown;
        isCollapsed?: unknown;
      };
      const hasSize =
        typeof size === 'number' && Number.isFinite(size) && size > 0;
      if (hasSize || isCollapsed === true) {
        return {
          size: hasSize ? (size as number) : null,
          isCollapsed: isCollapsed === true,
        };
      }
    }
  } catch {
    /* ignore */
  }
  return null;
}

export function persistState(
  key: string,
  state: PersistedResizableState,
): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

/** 没有 window 可测量时，已发布的兼容基数。 */
export const SERVER_BASIS = 1200;

export const DEFAULT_SIZE_FALLBACK = 250;
export const RESIZABLE_SIZE_GUIDANCE =
  'Use a non-negative number of pixels, an exact "Npx" string, an exact ' +
  '"N%" string from 0% to 100%, pixel(value), or ' +
  'percent(value, {min: pixel(value)}) / percent(value, {max: pixel(value)}).';

/** 解析、校验后的输入。 */
export type ParsedSize =
  | {kind: 'px'; value: number}
  | {kind: 'percent'; value: number; min?: number; max?: number};

const PX_PATTERN = /^(\d+(?:\.\d+)?)px$/;
const PERCENT_PATTERN = /^(\d+(?:\.\d+)?)%$/;

function parseSizeString(value: string): ParsedSize | null {
  // 精确保留已发布的原子快路径。
  const px = PX_PATTERN.exec(value);
  if (px) {
    const parsed = Number(px[1]);
    return Number.isFinite(parsed) ? {kind: 'px', value: parsed} : null;
  }
  const percentValue = PERCENT_PATTERN.exec(value);
  if (percentValue) {
    const parsed = Number(percentValue[1]);
    return Number.isFinite(parsed) && parsed <= 100
      ? {kind: 'percent', value: parsed}
      : null;
  }
  return null;
}

function parsePixelSize(value: unknown): number | null {
  if (typeof value !== 'object' || value == null || Array.isArray(value)) {
    return null;
  }
  const candidate = value as {type?: unknown; value?: unknown};
  return candidate.type === 'pixel' &&
    typeof candidate.value === 'number' &&
    Number.isFinite(candidate.value) &&
    candidate.value >= 0
    ? candidate.value
    : null;
}

function parsePercentSize(value: object): ParsedSize | null {
  if (Array.isArray(value)) {
    return null;
  }
  const candidate = value as {
    type?: unknown;
    value?: unknown;
    min?: unknown;
    max?: unknown;
  };
  if (
    candidate.type !== 'percent' ||
    typeof candidate.value !== 'number' ||
    !Number.isFinite(candidate.value) ||
    candidate.value < 0 ||
    candidate.value > 100
  ) {
    return null;
  }

  const hasMin = candidate.min !== undefined;
  const hasMax = candidate.max !== undefined;
  // 恰好一个边界（公开类型保证；这里守住 JavaScript 与 any）。
  if (hasMin === hasMax) {
    return null;
  }
  if (hasMin) {
    const min = parsePixelSize(candidate.min);
    return min == null ? null : {kind: 'percent', value: candidate.value, min};
  }
  const max = parsePixelSize(candidate.max);
  return max == null ? null : {kind: 'percent', value: candidate.value, max};
}

export function parseSize(value: unknown): ParsedSize | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 ? {kind: 'px', value} : null;
  }
  if (typeof value === 'string') {
    return parseSizeString(value);
  }
  if (typeof value === 'object' && value != null) {
    const pixelValue = parsePixelSize(value);
    return pixelValue == null
      ? parsePercentSize(value)
      : {kind: 'px', value: pixelValue};
  }
  return null;
}

/** 这个解析值是否必须在基数变化时重算。 */
export function dependsOnBasis(parsed: ParsedSize | null): boolean {
  return parsed?.kind === 'percent';
}

/** 按基数解析一个解析值，再应用它的一个像素边界。 */
export function toPixels(
  parsed: ParsedSize,
  basis: number | null,
): number | null {
  if (parsed.kind === 'px') {
    return parsed.value;
  }
  if (basis == null) {
    return null;
  }
  const percentagePx = Math.round((parsed.value / 100) * basis);
  if (parsed.min !== undefined) {
    return Math.max(percentagePx, parsed.min);
  }
  if (parsed.max !== undefined) {
    return Math.min(percentagePx, parsed.max);
  }
  return percentagePx;
}

function describeUnknown(value: unknown): string {
  if (typeof value === 'number' && !Number.isFinite(value)) {
    return String(value);
  }
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}

function describePixelCandidate(value: unknown): string {
  if (typeof value !== 'object' || value == null || Array.isArray(value)) {
    return describeUnknown(value);
  }
  const candidate = value as {type?: unknown; value?: unknown};
  return candidate.type === 'pixel'
    ? `{"type":"pixel","value":${describeUnknown(candidate.value)}}`
    : describeUnknown(value);
}

function describeSize(value: unknown): string {
  if (typeof value === 'object' && value != null && !Array.isArray(value)) {
    const candidate = value as {
      type?: unknown;
      value?: unknown;
      min?: unknown;
      max?: unknown;
    };
    if (candidate.type === 'pixel') {
      return describePixelCandidate(value);
    }
    if (candidate.type === 'percent') {
      const fields = [
        '"type":"percent"',
        `"value":${describeUnknown(candidate.value)}`,
      ];
      if (candidate.min !== undefined) {
        fields.push(`"min":${describePixelCandidate(candidate.min)}`);
      }
      if (candidate.max !== undefined) {
        fields.push(`"max":${describePixelCandidate(candidate.max)}`);
      }
      return `{${fields.join(',')}}`;
    }
  }
  return describeUnknown(value);
}

/**
 * 解析一个配置值；输入不被接受时按角色回退。警告只在开发期通过 `devWarn`；
 * 所有构建走同一确定性回退。
 */
export function resolveBound(
  raw: unknown,
  parsed: ParsedSize | null,
  basis: number | null,
  fallback: number,
  label: string,
  accepted: string,
  warn: DevWarnings | null,
  source = 'useResizable',
): number {
  if (raw === undefined) {
    return fallback;
  }
  // 保留已发布的显式无界最大值；其它角色仍拒绝非有限数字。
  if (raw === Infinity && fallback === Infinity) {
    return Infinity;
  }
  if (parsed == null) {
    warn?.(
      source,
      `${label}: ${describeSize(raw)} is not a size. ${accepted} ` +
        `Falling back to ${fallback}.`,
      label,
    );
    return fallback;
  }
  return toPixels(parsed, basis) ?? fallback;
}

/**
 * 容器在激活轴上的内容盒尺寸（不是边框盒：带边框/内距的容器否则会报告
 * 比百分比实际份额大几像素的基数，误差会落进 `aria-valuemax`）。
 */
export function measureContentBox(
  element: HTMLElement,
  direction: ResizableDirection,
  entry?: ResizeObserverEntry,
): number | null {
  const box = entry?.contentBoxSize?.[0];
  if (box) {
    return direction === 'vertical' ? box.blockSize : box.inlineSize;
  }
  const style =
    typeof window === 'undefined' ? null : window.getComputedStyle(element);
  if (style == null) {
    return null;
  }
  const size =
    direction === 'vertical'
      ? element.clientHeight -
        parseFloat(style.paddingTop) -
        parseFloat(style.paddingBottom)
      : element.clientWidth -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight);
  return Number.isFinite(size) ? size : null;
}

/** 视口在轴上的范围；无 window 时返回 null（官方 `readWindowExtent` 的最小等价）。 */
export function readWindowExtent(
  direction: ResizableDirection,
): number | null {
  if (typeof window === 'undefined') {
    return null;
  }
  return direction === 'vertical' ? window.innerHeight : window.innerWidth;
}

/**
 * 无配置最大值时报告的无界最大值：一个测量范围（容器内容盒或视口在轴上的
 * 范围），不低于当前尺寸、折叠时不低于解析后的最小值。区域不会被夹取到它，
 * 它只是分隔符播报的值（官方 `standInMaximum`）。
 */
export function standInMaximum(
  extent: number | null,
  size: number,
  min: number,
): number | undefined {
  if (extent == null || !Number.isFinite(extent)) {
    return undefined;
  }
  return Math.max(extent, size, min);
}

// =============================================================================
// 分隔符 ARIA 属性（官方 separatorAttributes.ts）
// =============================================================================

/** 分隔符调整的区域，按它播报的样子。 */
export interface SeparatorValue {
  /** 区域尺寸（px），折叠时为 0。 */
  readonly size: number;
  readonly minPx: number;
  /** 要播报的最大值；区域没有最大值时为 undefined。 */
  readonly maxPx: number | undefined;
  readonly isCollapsed: boolean;
  /** 折叠分隔符播报的值文本。 */
  readonly collapsedText: string;
}

export interface SeparatorState {
  readonly direction: ResizableDirection;
  readonly isDisabled: boolean;
  /** 区域的值；没有区域的分隔符没有。 */
  readonly value?: SeparatorValue;
}

export interface SeparatorAttributes {
  readonly 'aria-orientation': 'horizontal' | 'vertical';
  readonly 'aria-valuenow': number | undefined;
  readonly 'aria-valuemin': number | undefined;
  readonly 'aria-valuemax': number | undefined;
  readonly 'aria-valuetext': string | undefined;
  readonly 'aria-disabled': true | undefined;
  readonly tabIndex: 0;
}

/**
 * 分隔符的 ARIA 属性与 tab 停点。折叠区域的真实尺寸 0 低于 aria-valuemin，
 * 是非法的；所以折叠分隔符播报最小值，值文本说明已折叠。禁用的分隔符保留
 * tab 停点，键盘用户仍能到达并听到它被禁用。
 */
export function separatorAttributes(
  state: SeparatorState,
): SeparatorAttributes {
  const {value} = state;
  return {
    'aria-orientation':
      state.direction === 'horizontal' ? 'vertical' : 'horizontal',
    'aria-valuenow':
      value == null
        ? undefined
        : Math.min(Math.max(value.size, value.minPx), value.maxPx ?? Infinity),
    'aria-valuemin': value?.minPx,
    'aria-valuemax':
      value?.maxPx != null && Number.isFinite(value.maxPx)
        ? value.maxPx
        : undefined,
    'aria-valuetext': value?.isCollapsed ? value.collapsedText : undefined,
    'aria-disabled': state.isDisabled || undefined,
    tabIndex: 0,
  };
}

// =============================================================================
// useResizable → ResizeHandle 的通道
// =============================================================================

type CollapseControls = {collapse: () => void; expand: () => void};
const collapseControls = new WeakMap<ResizableProps, CollapseControls>();
const releaseEnds = new WeakMap<ResizableProps, (velocity: number) => void>();
const effectiveMaxima = new WeakMap<ResizableProps, number>();

/** 组件 `resizable` 槽背后的 props：直接用 useResizable 输出，或其 `props`。 */
export function resizablePropsOf(
  value: ResizableRegion | ResizableProps,
): ResizableProps {
  return 'props' in value ? value.props : value;
}

/** `props` 报告的最大值；手搓对象返回 undefined。 */
export function getEffectiveMaxPx(props: ResizableProps): number | undefined {
  return effectiveMaxima.get(props);
}

/** hook 为 `props` 注册的折叠/展开对；手搓对象返回 undefined。 */
export function getCollapseControls(
  props: ResizableProps,
): CollapseControls | undefined {
  return collapseControls.get(props);
}

/** 以释放速度结束 `props` 的拖拽；非 hook 返回的 props 只调用 `_onResizeEnd`。 */
export function endResizeAt(props: ResizableProps, velocity: number): void {
  const end = releaseEnds.get(props);
  if (end == null) {
    props._onResizeEnd();
    return;
  }
  end(velocity);
}

export function registerCollapseControls(
  props: ResizableProps,
  controls: CollapseControls,
): void {
  collapseControls.set(props, controls);
}

export function registerReleaseEnd(
  props: ResizableProps,
  end: (velocity: number) => void,
): void {
  releaseEnds.set(props, end);
}

export function registerEffectiveMaxPx(
  props: ResizableProps,
  maxPx: number,
): void {
  effectiveMaxima.set(props, maxPx);
}

/** 开发期警告的便利包装（供 model 内部使用）。 */
export {devWarn};

/** 类型导出便利：`ResizableSize` 由 utils 定义，model 再导出供内部使用。 */
export type {PixelWidth, ResizableSize};
