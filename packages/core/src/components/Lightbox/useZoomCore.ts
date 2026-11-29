// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Lightbox/useZoomCore.ts（478 行）

/**
 * @file useZoomCore.ts
 * @input 舞台元素（裁剪并居中照片的盒）、手势挂载元素（画廊的 track）、
 *   缩放是否开启、当前项的 key、缩放回调
 * @output `useZoomCore`：Lightbox 的缩放舞台（每种指针都走这里）。照片的变换
 *   通过本地运动内核书写，所有缩放（含键盘缩放/平移）都落在 `springs.settle`
 *   上；API 告诉外层 pager 照片是否已在边缘（isAtEdge）
 * @position Lightbox 的共享缩放舞台（内部）；useZoomStage.ts 驱动指针路径，
 *   几何在 zoomStage.ts。
 *
 * 语义差异（登记在 docs/parity/Lightbox.md）：
 * - 无布局引擎（SSR/jsdom）时 measure 用 1×1 兜底几何，使键盘/双击仍能切换
 *   `aria-pressed`；真实浏览器始终用实测盒。
 *
 * motion 内核即共享 animator（WAAPI 合成器 + 主题 tempo + Reduce Motion 政策），
 * 经本目录 motionEngine.ts 的旧接口适配层使用。
 */

import {onBeforeUnmount, onMounted, watch} from 'vue';
import {
  createMotionEngine,
  toSpring,
  type MotionEngine,
} from './motionEngine';
import {
  IDENTITY,
  SETTLE_SPRING,
  doubleClickTarget,
  doubleTapScaleFor,
  isZoomed,
  maxScaleFor,
  pannedBy,
  releasedZoomTarget,
  restRange,
  restingTransform,
  transformForResize,
  type StagePoint,
  type ZoomGeometry,
  type ZoomTransform,
} from './zoomStage';

/** 手指/鼠标正在拖拽一张已缩放的照片时写在舞台上。 */
export const ZOOM_DRAGGING_ATTRIBUTE = 'data-zoom-dragging';

/** 拖拽的初始方向（屏幕上）。 */
export type PanDirection = 'left' | 'right';

export interface UseZoomCoreOptions {
  /** 舞台：照片被适配并居中的盒（裁剪它）。 */
  stage: () => HTMLElement | null;
  /** 手势挂载与 resize 观察的元素：画廊的 track（默认同舞台）。 */
  surface?: () => HTMLElement | null;
  /** 缩放开启（有 hasZoom 的图片项）。 */
  isEnabled: () => boolean;
  /** 换项时变化：照片回到适配尺寸。 */
  itemKey: () => unknown;
  /** 照片进入/离开缩放。 */
  onZoomedChange: (isZoomed: boolean) => void;
}

/** Lightbox 调用的 API：照片的 ref/attach 与键盘缩放、平移。 */
export interface ZoomStage {
  /** 当前页照片元素（应用变换与缩放的对象）。 */
  attachContent(element: HTMLElement | null): void;
  /** 现在是否已缩放。 */
  isZoomed(): boolean;
  /** 键盘：绕舞台中心放大 2×，已缩放时缩回。 */
  toggle(): void;
  zoomIn(): void;
  zoomOut(): void;
  /** 键盘：把已缩放照片平移 (dx, dy) px，保持在舞台内。 */
  panBy(dx: number, dy: number): void;
  /** 鼠标/笔的双击（浏览器 dblclick）：按点 2×，已缩放时缩回。 */
  doubleClickAt(clientX: number, clientY: number): void;
  /** 已缩放照片往 `direction` 方向是否已无可动（边缘贴住舞台）。 */
  isAtEdge(direction: PanDirection): boolean;
}

interface ClientPoint {
  readonly x: number;
  readonly y: number;
}

/** useZoomStage.ts 驱动 core 所需的内部面。 */
export interface ZoomCore {
  readonly api: ZoomStage;
  readonly animator: MotionEngine;
  readonly geometryRef: {current: ZoomGeometry | null};
  readonly targetRef: {current: ZoomTransform};
  readonly zoomedRef: {current: boolean};
  /** 读舞台与照片（布局）：一次 start 时。 */
  measure(): ZoomGeometry | null;
  /** 客户端 px → 舞台 px（用最后一次 measure 的原点）。 */
  toStage(point: ClientPoint): StagePoint;
  /** 照片现在显示在哪（呈现值）。 */
  current(): ZoomTransform;
  /** 立即把照片显示在 `transform`。 */
  write(transform: ZoomTransform): void;
  /** 照片要去哪（非 core 启动的动画落定时用）。 */
  setTarget(transform: ZoomTransform): void;
  setZoomed(next: boolean): void;
  /** 照片是否在动（显示值与目标不同）。 */
  isMoving(): boolean;
  /** 已缩放照片往 `direction` 的边缘是否贴住舞台。 */
  isAtEdgeOf(geometry: ZoomGeometry, direction: PanDirection): boolean;
  /** 落在 `springs.settle` 上（释放越界、双击、鼠标双击、键盘缩放/平移）。 */
  settleTo(
    geometry: ZoomGeometry,
    target: ZoomTransform,
    options?: {touchRelease?: boolean; scaleVelocity?: number},
  ): void;
  /** 照片回到适配尺寸（换项/重新打开）。 */
  reset(): void;
  /** 元素就绪/换页后调用：绑定照片元素并（重新）观察 resize。 */
  refreshElements(): void;
}

export function useZoomCore(options: UseZoomCoreOptions): ZoomCore {
  // 组件生命周期内只一个动画器；照片元素由 attachContent 绑定。
  const animator = createMotionEngine(null);
  let contentElement: HTMLElement | null = null;
  const geometryRef: {current: ZoomGeometry | null} = {current: null};
  const origin = {x: 0, y: 0};
  const zoomedRef = {current: false};
  const targetRef: {current: ZoomTransform} = {current: IDENTITY};
  let observer: ResizeObserver | null = null;

  const contentRef = (element: HTMLElement | null): void => {
    contentElement = element;
    animator.attach(element);
  };

  /**
   * 只在一次手势/键盘缩放开始时读布局：舞台盒 + 照片的 used size。无布局
   * 引擎时（0 尺寸）用 1×1 兜底，避免无意义的 no-op。
   */
  const measure = (): ZoomGeometry | null => {
    const stage = options.stage();
    const content = contentElement;
    const view = stage?.ownerDocument.defaultView;
    if (stage == null || content == null || view == null) return null;
    const rect = stage.getBoundingClientRect();
    const width = rect.width > 0 ? rect.width : stage.clientWidth || 1;
    const height = rect.height > 0 ? rect.height : stage.clientHeight || 1;
    const used = view.getComputedStyle(content);
    const fitWidth =
      parseFloat(used.width) || content.offsetWidth || Math.min(width, 1);
    const fitHeight =
      parseFloat(used.height) || content.offsetHeight || Math.min(height, 1);
    if (!(width > 0 && height > 0 && fitWidth > 0 && fitHeight > 0)) return null;
    origin.x = rect.left + stage.clientLeft;
    origin.y = rect.top + stage.clientTop;
    const naturalWidth =
      content.tagName === 'IMG' ? (content as HTMLImageElement).naturalWidth : 0;
    const natural = naturalWidth > 0 ? naturalWidth : fitWidth;
    const doubleTapScale = doubleTapScaleFor(width, height, fitWidth, fitHeight);
    const geometry: ZoomGeometry = {
      width,
      height,
      fit: {
        x: (width - fitWidth) / 2,
        y: (height - fitHeight) / 2,
        width: fitWidth,
        height: fitHeight,
      },
      minScale: 1,
      maxScale: maxScaleFor(
        natural,
        fitWidth,
        view.devicePixelRatio || 1,
        doubleTapScale,
      ),
      doubleTapScale,
    };
    geometryRef.current = geometry;
    return geometry;
  };

  const toStage = (point: ClientPoint): StagePoint => ({
    x: point.x - origin.x,
    y: point.y - origin.y,
  });

  const current = (): ZoomTransform => ({
    x: animator.get('x'),
    y: animator.get('y'),
    scale: animator.get('scale'),
  });

  const write = (transform: ZoomTransform): void => {
    targetRef.current = transform;
    animator.set({x: transform.x, y: transform.y, scale: transform.scale});
  };

  const setTarget = (transform: ZoomTransform): void => {
    targetRef.current = transform;
  };

  const isMoving = (): boolean => {
    const shown = current();
    const target = targetRef.current;
    return (
      Math.abs(shown.x - target.x) > 0.01 ||
      Math.abs(shown.y - target.y) > 0.01 ||
      Math.abs(shown.scale - target.scale) > 0.0001
    );
  };

  const isAtEdgeOf = (
    geometry: ZoomGeometry,
    direction: PanDirection,
  ): boolean => {
    const {x, scale} = targetRef.current;
    const range = restRange(geometry, scale);
    return direction === 'left'
      ? x <= range.x.min + 0.5
      : x >= range.x.max - 0.5;
  };

  const setZoomed = (next: boolean): void => {
    if (zoomedRef.current === next) return;
    zoomedRef.current = next;
    options.onZoomedChange(next);
  };

  const settleTo = (
    geometry: ZoomGeometry,
    target: ZoomTransform,
    {
      touchRelease = false,
      scaleVelocity = 0,
    }: {touchRelease?: boolean; scaleVelocity?: number} = {},
  ): void => {
    const from = current();
    animator.stop();
    // Reduce Motion 交叉淡化被中途停住会把照片留在半透明：每次落定都从满
    // 不透明度开始并结束在满不透明度。
    if (animator.get('opacity') !== 1) animator.set({opacity: 1});
    targetRef.current = target;
    setZoomed(isZoomed(geometry, target));
    if (
      from.x === target.x &&
      from.y === target.y &&
      from.scale === target.scale
    ) {
      return;
    }
    const span = target.scale - from.scale;
    const rate =
      Number.isFinite(scaleVelocity) && span !== 0 ? scaleVelocity / span : 0;
    animator.animate(
      {x: target.x, y: target.y, scale: target.scale},
      {
        spring: toSpring(SETTLE_SPRING),
        velocity: {
          x: (target.x - from.x) * rate,
          y: (target.y - from.y) * rate,
          scale: span * rate,
        },
        touchRelease,
      },
    );
  };

  const reset = (): void => {
    animator.stop();
    animator.set({x: 0, y: 0, scale: 1, opacity: 1});
    targetRef.current = IDENTITY;
    zoomedRef.current = false;
    geometryRef.current = null;
  };

  const onResize = (): void => {
    const before = geometryRef.current;
    if (before == null || !zoomedRef.current) return;
    const after = measure();
    if (after == null) return;
    animator.stop();
    const next = transformForResize(before, after, targetRef.current);
    write(next);
    setZoomed(isZoomed(after, next));
  };

  const api: ZoomStage = {
    attachContent: contentRef,
    isZoomed: () => zoomedRef.current,
    toggle: () => (zoomedRef.current ? api.zoomOut() : api.zoomIn()),
    zoomIn: () => {
      const geometry = measure();
      if (geometry == null || zoomedRef.current) return;
      settleTo(geometry, releasedZoomTarget(geometry, targetRef.current));
    },
    zoomOut: () => {
      const geometry = measure();
      if (geometry == null || !zoomedRef.current) return;
      settleTo(
        geometry,
        restingTransform(geometry, {...IDENTITY, scale: geometry.minScale}),
      );
    },
    panBy: (dx, dy) => {
      const geometry = measure();
      if (geometry == null || !zoomedRef.current) return;
      settleTo(geometry, pannedBy(geometry, targetRef.current, dx, dy));
    },
    doubleClickAt: (clientX, clientY) => {
      const geometry = measure();
      if (geometry == null) return;
      const point = toStage({x: clientX, y: clientY});
      settleTo(geometry, doubleClickTarget(geometry, current(), point));
    },
    isAtEdge: direction => {
      const geometry = geometryRef.current ?? measure();
      if (geometry == null || !zoomedRef.current) return true;
      return isAtEdgeOf(geometry, direction);
    },
  };

  const refreshElements = (): void => {
    const surface = options.surface?.() ?? options.stage();
    observer?.disconnect();
    observer = null;
    // 当前页的照片元素：页面换页后元素会变，由调用方在换页/打开后重新调用。
    // 绑定与缩放开关无关（官方 contentRef 始终挂在当前页 img 上）：无缩放的
    // 触摸查看器同样拖拽关闭，照片跟手需要 animator 已绑定。
    const stage = options.stage();
    const image = stage?.querySelector('img') ?? null;
    contentRef(image);
    if (surface == null) return;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => onResize());
      observer.observe(surface);
    }
  };

  watch(
    () => options.itemKey(),
    () => reset(),
    {flush: 'post'},
  );
  watch(
    () => options.isEnabled(),
    () => refreshElements(),
    {flush: 'post'},
  );
  onMounted(() => refreshElements());
  onBeforeUnmount(() => {
    observer?.disconnect();
    observer = null;
    animator.dispose();
  });

  return {
    api,
    animator,
    geometryRef,
    targetRef,
    zoomedRef,
    measure,
    toStage,
    current,
    write,
    setTarget,
    setZoomed,
    isMoving,
    isAtEdgeOf,
    settleTo,
    reset,
    refreshElements,
  };
}
