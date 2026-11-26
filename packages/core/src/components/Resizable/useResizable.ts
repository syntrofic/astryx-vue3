// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Resizable/useResizable.ts（653 行）

/**
 * @file useResizable.ts
 * @input resize 配置（defaultSize/minSize/maxSize/snaps）、折叠配置
 *   （collapsible/defaultIsCollapsed/isCollapsed）、containerRef/direction/autoSaveId
 * @output `useResizable`：单区域与多区域两种形态，返回 `size` / `isCollapsed` /
 *   `collapse` / `expand` / `resize` / `props`（传给组件 `resizable` 或 ResizeHandle）
 * @position 公开 hook；布局组件经 `resizable` prop 消费。
 *
 * LayoutPanel 接收区域更新，协调边缘滑动、相邻布局与折叠焦点。
 * 指针释放使用共享投影、rubber band 和 settle spring。
 */

import {
  getCurrentInstance,
  onBeforeUnmount,
  nextTick,
  onMounted,
  reactive,
  watchEffect,
} from 'vue';
import {createDevWarnings, isHTMLElement} from '../../composables';
import {project} from '../../motion/projection';
import {
  closingPaneSlide, createPaneOvershoot, isResizablePointerDrag, preparePaneCloseRelease, setResizablePointerDrag,
  timePaneRelease,
} from './resizablePane';
import type {ResizableSize} from './Resizable.utils';
import {
  DEFAULT_COLLAPSED_SIZE,
  DEFAULT_MIN,
  DEFAULT_SIZE_FALLBACK,
  RESIZABLE_SIZE_GUIDANCE,
  SERVER_BASIS,
  clampSize,
  dependsOnBasis,
  loadPersistedState,
  measureContentBox,
  parseSize,
  persistState,
  readWindowExtent,
  registerCollapseControls,
  registerEffectiveMaxPx,
  registerReleaseEnd,
  resolveBound,
  standInMaximum,
  type PersistedResizableState,
  type ResizableDirection,
} from './Resizable.model';
import type {
  ContainerRefLike,
  ResizableProps,
  ResizableRegion,
  ResizableRegionConfig,
  UseResizableMultiConfig,
  UseResizableSingleConfig,
} from './Resizable.types';

/** 官方 `ResizableRegionConfig` + 容器配置的内部选项形状。 */
interface RegionOptions extends ResizableRegionConfig {
  containerRef?: ContainerRefLike;
  direction?: ResizableDirection;
  autoSaveId?: string;
  defaultIsCollapsed?: boolean;
  isCollapsed?: boolean;
  onSizeChange?: (size: number) => void;
  onCollapseChange?: (isCollapsed: boolean) => void;
}

/** 读取容器 ref：官方 `{current}` 或 Vue `Ref`。 */
function readContainer(ref: ContainerRefLike | undefined): HTMLElement | null {
  if (ref == null) {
    return null;
  }
  // Deep-reactive configuration may unwrap a nested Vue ref on property access.
  if (isHTMLElement(ref)) return ref;
  if ('current' in ref) {
    return ref.current;
  }
  return ref.value;
}

/** 工厂报告的只读快照（官方 `ResizableSnapshot`）。 */
export interface ResizableSnapshot {
  readonly size: number;
  readonly isCollapsed: boolean;
  readonly expandedSize: number;
  readonly minPx: number;
  readonly maxPx: number;
  readonly effectiveMaxPx: number | undefined;
}

/** 一次区域的响应式状态。 */
interface RegionState {
  size: number;
  isCollapsed: boolean;
  expandedSize: number;
  minPx: number;
  maxPx: number;
  effectiveMaxPx: number | undefined;
  /** 供 handle 的 `props` 读取的配置镜像。 */
  snaps: number[];
  collapsedSize: number;
  collapsible: boolean;
  direction: ResizableDirection;
}

/**
 * 单区域：创建状态、props 与手势模型。所有配置在 `watchEffect` 里读取，
 * 因此调用方可以把 `props` / `reactive` 配置传进来（属性访问会被追踪）。
 */
function createRegion(options: RegionOptions): ResizableRegion {
  const warn = createDevWarnings();
  const state = reactive<RegionState>({
    collapsedSize: options.collapsedSize ?? DEFAULT_COLLAPSED_SIZE,
    collapsible: options.collapsible ?? false,
    direction: options.direction ?? 'horizontal',
    effectiveMaxPx: undefined,
    expandedSize: DEFAULT_SIZE_FALLBACK,
    isCollapsed: false,
    maxPx: Infinity,
    minPx: DEFAULT_MIN,
    size: 0,
    snaps: options.snaps ?? [],
  });

  const isControlled = (): boolean => options.isCollapsed !== undefined;
  const collapsible = (): boolean => options.collapsible ?? false;
  const snaps = (): number[] => options.snaps ?? [];
  const direction = (): ResizableDirection => options.direction ?? 'horizontal';

  let persisted: PersistedResizableState | null = options.autoSaveId
    ? loadPersistedState(options.autoSaveId)
    : null;
  let persistedKey = options.autoSaveId;
  let uncontrolledIsCollapsed =
    persisted?.isCollapsed ?? options.defaultIsCollapsed ?? false;
  let chosenSize: number | null | undefined = undefined;
  let initialDefault: {px: number; isFinal: boolean} | null = null;
  let written: {key: string; size: number; isCollapsed: boolean} | null = null;

  // 百分比基数。
  let containerElement: HTMLElement | null = null;
  let containerBasis: number | null = null;
  let observer: ResizeObserver | null = null;
  let observedWidth = -1;
  // 一次手势只用一个稳定的基数。
  let gestureBasis: number | null = null;
  let isGestureActive = false;
  let dragStartSize = 0;
  let pointerSize = 0;
  let sizeBeforeDrag: number | undefined;
  let carriesToSnap = false;
  let heldSlide: ReturnType<typeof closingPaneSlide>;
  const overshoot = createPaneOvershoot(() => props);
  let stopPaneCloseRelease: ReturnType<typeof preparePaneCloseRelease>;

  const liveBasis = (): number => {
    if (readContainer(options.containerRef) != null) {
      return containerBasis != null && containerBasis > 0
        ? containerBasis
        : SERVER_BASIS;
    }
    return typeof window === 'undefined' ? SERVER_BASIS : window.innerWidth;
  };
  const isBasisMeasured = (): boolean =>
    readContainer(options.containerRef) == null || (containerBasis ?? 0) > 0;

  function observeContainer(): void {
    const element = readContainer(options.containerRef);
    if (element === containerElement) {
      return;
    }
    observer?.disconnect();
    observer = null;
    containerElement = element;
    containerBasis = null;
    if (element == null || typeof ResizeObserver === 'undefined') {
      return;
    }
    observer = new ResizeObserver(entries => {
      const entry = entries[0];
      containerBasis = measureContentBox(element, direction(), entry);
      const rounded = Math.round(containerBasis ?? 0);
      if (rounded === observedWidth) {
        return;
      }
      observedWidth = rounded;
      recompute();
    });
    observer.observe(element);
  }

  /** 已折叠状态：受控时读调用方的值。 */
  const readIsCollapsed = (): boolean =>
    collapsible() &&
    (isControlled()
      ? Boolean(options.isCollapsed)
      : uncontrolledIsCollapsed);

  /**
   * 从配置、基数与选择重算区域状态（官方 `compute()` 的等价物）。
   */
  function recompute(): void {
    // 读取所有配置属性（追踪响应式依赖）。
    const parsedMin = parseSize(options.minSize);
    const parsedMax = parseSize(options.maxSize);
    const parsedDefault = parseSize(options.defaultSize);
    const currentSnaps = snaps();
    const basis = gestureBasis ?? liveBasis();
    const measured = isBasisMeasured();
    const needsContainer = readContainer(options.containerRef) != null;
    const basisForBounds = needsContainer || currentSnaps !== null ? basis : basis;

    const min = resolveBound(
      options.minSize,
      parsedMin,
      basisForBounds,
      DEFAULT_MIN,
      'minSize',
      RESIZABLE_SIZE_GUIDANCE,
      warn,
    );
    const max = resolveBound(
      options.maxSize,
      parsedMax,
      basisForBounds,
      Infinity,
      'maxSize',
      RESIZABLE_SIZE_GUIDANCE,
      warn,
    );
    // 依赖基数的 default 只解析一次成像素；基数真实后即为最终值。
    if (initialDefault == null || !initialDefault.isFinal) {
      initialDefault = {
        isFinal: measured,
        px: resolveBound(
          options.defaultSize,
          parsedDefault,
          basis,
          DEFAULT_SIZE_FALLBACK,
          'defaultSize',
          RESIZABLE_SIZE_GUIDANCE,
          warn,
        ),
      };
    }
    const defaultPx = initialDefault.px;
    if (chosenSize === undefined) {
      chosenSize =
        persisted?.size ??
        (measured ? clampSize(defaultPx, min, max, currentSnaps) : null);
    }
    if (measured && chosenSize == null) {
      // 容器测到了：临时基数曾代选的尺寸按真实基数选一次。
      chosenSize = clampSize(defaultPx, min, max, currentSnaps);
    }
    if (measured && !isGestureActive && chosenSize != null) {
      chosenSize = clampSize(chosenSize, min, max, currentSnaps);
    }
    const expanded = clampSize(
      chosenSize ?? defaultPx,
      min,
      max,
      isGestureActive ? [] : currentSnaps,
    );
    const nextCollapsed = readIsCollapsed();
    const effectiveMax =
      max !== Infinity
        ? max
        : standInMaximum(
            needsContainer ? containerBasis : readWindowExtent(direction()),
            nextCollapsed ? min : expanded,
            min,
          );

    if (min > max) {
      warn(
        'useResizable',
        `the resolved minimum (${min}px) is above the resolved maximum ` +
          `(${max}px). The maximum wins.`,
        'inverted',
      );
    }

    state.minPx = min;
    state.maxPx = max;
    state.expandedSize = expanded;
    state.isCollapsed = nextCollapsed;
    state.size = nextCollapsed ? 0 : expanded;
    state.effectiveMaxPx = effectiveMax;
    // handle 的 aria-valuemax 通道：无配置最大值时用测量范围替身（官方
    // `registerEffectiveMaxPx`）。
    if (effectiveMax != null && propsReady) {
      registerEffectiveMaxPx(props, effectiveMax);
    }
    state.snaps = currentSnaps;
    state.collapsedSize = options.collapsedSize ?? DEFAULT_COLLAPSED_SIZE;
    state.collapsible = collapsible();
    state.direction = direction();

    persist();
  }

  /** 基数未测量或手势进行中不写入。 */
  function persist(): void {
    const key = options.autoSaveId;
    if (key == null || key === '' || !isBasisMeasured() || isGestureActive) {
      return;
    }
    const next = {isCollapsed: state.isCollapsed, key, size: state.expandedSize};
    if (
      written == null ||
      written.key !== next.key ||
      written.size !== next.size ||
      written.isCollapsed !== next.isCollapsed
    ) {
      written = next;
      persistState(key, {isCollapsed: next.isCollapsed, size: next.size});
    }
    persistedKey = key;
  }

  /** 手势开始：基数在整次手势中保持不变。 */
  function start(): void {
    stopPaneCloseRelease?.(true);
    stopPaneCloseRelease = undefined;
    gestureBasis = liveBasis();
    isGestureActive = true;
    carriesToSnap = false;
    const collapsed = readIsCollapsed();
    const isPointer = isResizablePointerDrag(props);
    sizeBeforeDrag = collapsed ? undefined : state.expandedSize;
    dragStartSize = collapsed ? 0 : state.expandedSize;
    heldSlide = collapsed && isPointer ? closingPaneSlide(props) : undefined;
    if (heldSlide?.hold()) {
      dragStartSize = pointerSize = heldSlide.shown();
      if (dragStartSize >= state.minPx) reopenFromSlide(dragStartSize);
      return;
    }
    heldSlide = undefined;
    if (isPointer) dragStartSize += overshoot.catch();
    pointerSize = dragStartSize;
  }

  function reopenFromSlide(size: number): void {
    const clamped = clampSize(size, state.minPx, state.maxPx, []);
    carriesToSnap = snaps().length > 0 && !snaps().includes(clamped);
    if (!isControlled()) uncontrolledIsCollapsed = false;
    chosenSize = clamped;
    const slide = heldSlide ?? closingPaneSlide(props);
    heldSlide = undefined;
    recompute();
    options.onCollapseChange?.(false);
    options.onSizeChange?.(clamped);
    if (isControlled()) void nextTick(() => {
      if (readIsCollapsed()) slide?.resume();
    });
  }

  /** 手势移动了 `delta` px。 */
  function move(delta: number): void {
    const raw = dragStartSize + delta;
    const previous = pointerSize;
    pointerSize = raw;
    if (heldSlide) {
      if (raw < state.minPx) heldSlide.moveTo(Math.max(0, raw));
      else reopenFromSlide(raw);
      return;
    }
    if (carriesToSnap && snaps().some(snap => (snap - previous) * (snap - raw) <= 0)) {
      carriesToSnap = false;
    }
    const collapsedSize = options.collapsedSize ?? DEFAULT_COLLAPSED_SIZE;
    if (readIsCollapsed()) {
      // 折叠面板在指针越过折叠尺寸后打开；打开的面板拖拽中永不折叠。
      if (raw < collapsedSize) {
        return;
      }
      if (!isControlled()) {
        uncontrolledIsCollapsed = false;
      }
      options.onCollapseChange?.(false);
    }
    if (isResizablePointerDrag(props)) overshoot.draw(raw, state.minPx, state.maxPx);
    const clamped = clampSize(raw, state.minPx, state.maxPx, carriesToSnap ? [] : snaps());
    chosenSize = clamped;
    recompute();
    options.onSizeChange?.(clamped);
  }

  /**
   * 手势结束。抬升时决定关闭：低于折叠尺寸，或按速度投影后仍低于它，
   * 否则保持打开（官方 `end()` 的等价物）。
   */
  function end(velocity = 0): void {
    const collapsedSize = options.collapsedSize ?? DEFAULT_COLLAPSED_SIZE;
    const projected = project(pointerSize, velocity);
    if (heldSlide) {
      const current = heldSlide;
      heldSlide = undefined;
      if (Math.min(pointerSize, projected) < collapsedSize) {
        current.resume();
      } else {
        // The release opens independently of the drag and gets its own slide.
        setResizablePointerDrag(props, false);
        timePaneRelease(props, velocity, Math.max(state.minPx - pointerSize, 1));
        reopenFromSlide(state.minPx);
      }
      gestureBasis = null;
      isGestureActive = false;
      recompute();
      return;
    }
    const closes =
      collapsible() &&
      !readIsCollapsed() &&
      Math.min(pointerSize, projected) < collapsedSize;
    if (closes) {
      if (isResizablePointerDrag(props)) {
        stopPaneCloseRelease = preparePaneCloseRelease(
          props, Math.max(state.size + overshoot.shown(), 0), velocity, overshoot,
        );
        if (!stopPaneCloseRelease) overshoot.release(velocity);
        if (sizeBeforeDrag !== undefined) chosenSize = sizeBeforeDrag;
      } else {
        overshoot.clear();
      }
      if (!isControlled()) {
        uncontrolledIsCollapsed = true;
      }
      options.onCollapseChange?.(true);
      options.onSizeChange?.(0);
    } else if (carriesToSnap) {
      carriesToSnap = false;
      const snapped = clampSize(pointerSize, state.minPx, state.maxPx, snaps());
      chosenSize = snapped;
      overshoot.clear();
      options.onSizeChange?.(snapped);
    } else if (isResizablePointerDrag(props)) {
      overshoot.release(velocity);
    }
    gestureBasis = null;
    isGestureActive = false;
    recompute();
  }

  function cancel(): void {
    heldSlide?.resume();
    heldSlide = undefined;
    overshoot.release(0);
    gestureBasis = null;
    isGestureActive = false;
    recompute();
  }

  function collapse(): void {
    if (!collapsible() || readIsCollapsed()) {
      return;
    }
    if (!isControlled()) {
      uncontrolledIsCollapsed = true;
    }
    recompute();
    options.onCollapseChange?.(true);
    options.onSizeChange?.(0);
  }

  function expand(): void {
    const wasCollapsed = readIsCollapsed();
    if (!isControlled()) {
      uncontrolledIsCollapsed = false;
    }
    recompute();
    if (wasCollapsed) {
      options.onCollapseChange?.(false);
    }
    options.onSizeChange?.(state.expandedSize);
  }

  function resize(next: number): void {
    if (!Number.isFinite(next) || next < 0) {
      warn(
        'useResizable',
        `resize(${String(next)}) is not a pixel size. Keeping the current ` +
          'size. Percentages configure the hook; they are not a ' +
          'programmatic input.',
      );
      return;
    }
    const wasCollapsed = readIsCollapsed();
    const clamped = clampSize(next, state.minPx, state.maxPx, snaps());
    chosenSize = clamped;
    if (!isControlled()) {
      uncontrolledIsCollapsed = false;
    }
    recompute();
    if (wasCollapsed) {
      options.onCollapseChange?.(false);
    }
    options.onSizeChange?.(clamped);
  }

  /** 行组件的 `resizable` prop：getter 读取响应式 state。 */
  const props = {} as ResizableProps;
  let propsReady = false;
  Object.defineProperties(props, {
    _size: {enumerable: true, get: () => state.size},
    _isCollapsed: {enumerable: true, get: () => state.isCollapsed},
    _minSizePx: {enumerable: true, get: () => state.minPx},
    _maxSizePx: {enumerable: true, get: () => state.maxPx},
    _snaps: {enumerable: true, get: () => state.snaps},
    _collapsedSize: {enumerable: true, get: () => state.collapsedSize},
    _collapsible: {enumerable: true, get: () => state.collapsible},
    _direction: {enumerable: true, get: () => state.direction},
    _isResizableProps: {enumerable: true, get: () => true as const},
    _onResizeStart: {value: start},
    _onResizeMove: {value: move},
    _onResizeEnd: {value: () => end(0)},
    _onResizeCancel: {value: cancel},
  });
  registerCollapseControls(props, {collapse, expand});
  registerReleaseEnd(props, velocity => end(velocity));
  propsReady = true;

  const region: ResizableRegion = {
    collapse,
    expand,
    props,
    resize,
    get isCollapsed() {
      return state.isCollapsed;
    },
    get size() {
      return state.size;
    },
  };

  // 无容器时百分比边界跟随视口。官方只在需要时监听；这里等价地按需切换。
  let hasViewportListener = false;
  const onViewportResize = (): void => {
    recompute();
  };
  const syncViewport = (): void => {
    const needs =
      readContainer(options.containerRef) == null &&
      (dependsOnBasis(parseSize(options.minSize)) ||
        dependsOnBasis(parseSize(options.maxSize)));
    if (needs && !hasViewportListener && typeof window !== 'undefined') {
      window.addEventListener('resize', onViewportResize);
      hasViewportListener = true;
    } else if (!needs && hasViewportListener) {
      window.removeEventListener('resize', onViewportResize);
      hasViewportListener = false;
    }
  };

  const instance = getCurrentInstance();
  let canListenToViewport = instance == null;
  const stopWatch = watchEffect(() => {
    observeContainer();
    if (canListenToViewport) syncViewport();
    recompute();
  });
  if (instance != null) {
    onMounted(() => {
      canListenToViewport = true;
      observeContainer();
      syncViewport();
      recompute();
    });
    onBeforeUnmount(() => {
      stopWatch();
      heldSlide?.resume();
      stopPaneCloseRelease?.(false);
      overshoot.clear();
      observer?.disconnect();
      observer = null;
      if (hasViewportListener) {
        window.removeEventListener('resize', onViewportResize);
        hasViewportListener = false;
      }
    });
  } else {
    // 组件外调用（纯逻辑测试）：手动观察一次，不做生命周期清理。
    observeContainer();
    syncViewport();
    recompute();
  }

  // 生效一次观察/重算，让 SSR 首帧也有稳定值。
  recompute();
  void persistedKey;

  return region;
}

/** 一个 `resizable` 值是否是 useResizable 的单区域输出。 */
export function isResizableRegion(value: unknown): value is ResizableRegion {
  return (
    typeof value === 'object' &&
    value !== null &&
    'props' in (value as Record<string, unknown>)
  );
}

/**
 * 给布局区域加拖拽调整大小能力：单区域（含 snap 点、可折叠、localStorage
 * 持久化），或多区域（`regions`）。
 *
 * Vue 语义：配置在 `watchEffect` 中读取，因此可以传 `reactive`/`props` 对象让
 * 受控 `isCollapsed`、`containerRef` 等随渲染更新。多区域的 region key 必须
 * 稳定（与官方约定一致）。
 */
/** Removed keys must fail even when a variable bypasses excess-property checks. */
type RejectRemovedPixelBounds<Config> = Config extends unknown
  ? Config & {minSizePx?: never; maxSizePx?: never}
  : never;

type SingleResizableArgument<Config> = Config extends unknown
  ? 'regions' extends keyof Config
    ? never
    : RejectRemovedPixelBounds<Config>
  : never;

type MultiResizableArgument<Config extends UseResizableMultiConfig> =
  Config extends unknown
    ? Config & {
        regions: {
          [Key in keyof Config['regions']]: RejectRemovedPixelBounds<
            Config['regions'][Key]
          >;
        };
      }
    : never;

export function useResizable<const Config extends UseResizableSingleConfig>(
  config: SingleResizableArgument<Config>,
): ResizableRegion;
export function useResizable<const Config extends UseResizableMultiConfig>(
  config: MultiResizableArgument<Config>,
): Record<string, ResizableRegion>;
export function useResizable(
  config: UseResizableSingleConfig | UseResizableMultiConfig,
): ResizableRegion | Record<string, ResizableRegion> {
  if ('regions' in config) {
    const result: Record<string, ResizableRegion> = {};
    for (const key of Object.keys(config.regions)) {
      const region = (): RegionOptions | undefined => config.regions[key];
      result[key] = createRegion({
        get defaultSize() { return region()?.defaultSize; },
        get minSize() { return region()?.minSize; },
        get maxSize() { return region()?.maxSize; },
        get collapsible() { return region()?.collapsible; },
        get collapsedSize() { return region()?.collapsedSize; },
        get snaps() { return region()?.snaps; },
        get defaultIsCollapsed() { return region()?.defaultIsCollapsed; },
        get isCollapsed() { return region()?.isCollapsed; },
        get onSizeChange() { return region()?.onSizeChange; },
        get onCollapseChange() { return region()?.onCollapseChange; },
        get containerRef() { return config.containerRef; },
        get direction() { return config.direction; },
        get autoSaveId() { return config.autoSaveId ? `${config.autoSaveId}:${key}` : undefined; },
      });
    }
    return result;
  }
  return createRegion(config as RegionOptions);
}

export type {
  ResizableRegion,
  ResizableRegionConfig,
  ResizableProps,
  ResizableConfig,
  UseResizableSingleConfig,
  UseResizableMultiConfig,
  ResizableDirection,
} from './Resizable.types';
export {
  endResizeAt,
  getCollapseControls,
  getEffectiveMaxPx,
  resizablePropsOf,
} from './Resizable.model';
export type {ResizableSize} from './Resizable.utils';
