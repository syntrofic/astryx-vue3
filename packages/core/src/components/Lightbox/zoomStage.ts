// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Lightbox/zoomStage.ts（472 行，逐行对齐）
// 以及 src/motion/{rubberBand,resolveSnapPoint,projection}.ts 的最小依赖子集。

/**
 * @file zoomStage.ts
 * @input 舞台尺寸、照片适配盒与像素尺寸、变换（相对适配盒的偏移与缩放）、指针位置
 * @output 缩放舞台的纯几何：缩放限制、静止位置、拖拽 rubber band、pinch 越界、
 *   保持某点不动的变换、键盘缩放、拖拽关闭
 * @position useZoomCore / useZoomStage 之下的纯数学；无 DOM、无框架。
 *
 * 模型是「可缩放的 UIScrollView」；常量来自官方 motion/uikit/zoomMedia.ts
 * （iOS 26.2 实测，逐值保留）。
 */

import {toSpring, solveSpring, type SpringDescription} from './motionEngine';
import type {MotionCurve} from './motionEngine';

/** 官方 `zoomMedia` 的数值子集。 */
export const ZOOM_MEDIA = {
  overshoot: {limitFactor: 2},
  viewer: {doubleTapZoom: 'aspectFill', maxPixelZoomMultiple: 6, pageGap: 40},
  dismiss: {
    scalePerTravelSquared: 4.91e-6,
    backdropAlphaPerTravelSquared: 1.35e-5,
    chromeAlphaPerPoint: 0.00533,
    chromeFadeStart: 17.8,
    cancelTravel: 10,
    projectionRate: 0.998,
    dismissPositionSpring: {mass: 1, stiffness: 918.09, damping: 60.6},
    dismissSizeSpring: {mass: 1, stiffness: 947.14, damping: 61.55},
  },
} as const;

/** UIScrollView 的减速率（每毫秒速度因子，官方 scroll.decelerationRate.normal）。 */
export const SCROLL_DECELERATION_RATE = 0.998;

/** 官方 springs.settle（SwiftUI `.smooth`：duration 0.5, bounce 0）。 */
export const SETTLE_SPRING: SpringDescription = {duration: 0.5, bounce: 0};

/** 官方 scroll.bounce（UIScrollView 回弹，与 settle 同值）。 */
export const SCROLL_BOUNCE_SPRING: SpringDescription = {duration: 0.5, bounce: 0};

// ---------------------------------------------------------------------------
// rubber band（官方 motion/rubberBand.ts）
// ---------------------------------------------------------------------------

/** UIScrollView 的 rubber band：手指越界 overflow 显示为 b。 */
export function rubberBand(
  overflow: number,
  dimension: number,
  coefficient: number = 0.55,
): number {
  if (!(dimension > 0)) return 0;
  const x = Math.abs(overflow);
  const banded = (1 - 1 / ((x * coefficient) / dimension + 1)) * dimension;
  return overflow < 0 ? -banded : banded;
}

/** rubberBand 的逆。 */
export function rubberBandInverse(
  displayed: number,
  dimension: number,
  coefficient: number = 0.55,
): number {
  if (!(dimension > 0)) return 0;
  const b = Math.abs(displayed);
  if (b >= dimension) return displayed < 0 ? -Infinity : Infinity;
  const x = ((dimension / coefficient) * b) / (dimension - b);
  return displayed < 0 ? -x : x;
}

/** 把原始值夹到 [min, max]，越界处 rubber band。 */
export function rubberBandClamp(
  value: number,
  min: number,
  max: number,
  dimension: number,
  coefficient: number = 0.55,
): number {
  if (value < min) return min + rubberBand(value - min, dimension, coefficient);
  if (value > max) return max + rubberBand(value - max, dimension, coefficient);
  return value;
}

/** rubberBandClamp 的逆。 */
export function rubberBandUnclamp(
  displayed: number,
  min: number,
  max: number,
  dimension: number,
  coefficient: number = 0.55,
): number {
  if (displayed < min) {
    return min + rubberBandInverse(displayed - min, dimension, coefficient);
  }
  if (displayed > max) {
    return max + rubberBandInverse(displayed - max, dimension, coefficient);
  }
  return displayed;
}

// ---------------------------------------------------------------------------
// 动量：官方 motion/decay.ts + projection.ts 的最小实现
// ---------------------------------------------------------------------------

function decayConstant(rate: number): number {
  return -1000 * Math.log(rate);
}

/** 某速度的滑行距离（UIScrollView 的衰减）。 */
export function decayRestDistance(
  velocity: number,
  rate: number = SCROLL_DECELERATION_RATE,
): number {
  return velocity / decayConstant(rate);
}

/** 一条指数衰减曲线（官方 solveDecay）。 */
export interface DecayCurve {
  readonly from: number;
  readonly rest: number;
  value(t: number): number;
  velocity(t: number): number;
  settleTime(threshold: number): number;
  timeToReach(target: number): number | null;
}

export function solveDecay({
  from,
  velocity,
  rate = SCROLL_DECELERATION_RATE,
}: {
  from: number;
  velocity: number;
  rate?: number;
}): DecayCurve {
  const lambda = decayConstant(rate);
  const rest = from + velocity / lambda;
  const speed0 = Math.abs(velocity);
  return {
    from,
    rest,
    value: t => from + (velocity * -Math.expm1(-lambda * t)) / lambda,
    velocity: t => velocity * Math.exp(-lambda * t),
    settleTime: threshold => {
      const remaining = speed0 / lambda;
      if (!(threshold > 0)) return Infinity;
      return remaining <= threshold ? 0 : Math.log(remaining / threshold) / lambda;
    },
    timeToReach: target => {
      if (velocity === 0) return target === from ? 0 : null;
      const fraction = (lambda * (target - from)) / velocity;
      if (fraction < 0 || fraction >= 1) return null;
      return -Math.log1p(-fraction) / lambda;
    },
  };
}

/** 释放投影距离（WWDC18）。 */
export function projectDistance(
  velocity: number,
  rate: number = SCROLL_DECELERATION_RATE,
): number {
  return ((velocity / 1000) * rate) / (1 - rate);
}

/** 把一条弹簧曲线延长到 duration 之后保持终点。 */
function settlingCurve(
  duration: number,
  end: number,
  at: (t: number) => number,
  velocity: (t: number) => number,
): MotionCurve {
  return {
    duration,
    at: t => (t >= duration ? end : at(t)),
    velocity: t => (t >= duration ? 0 : velocity(t)),
  };
}

/**
 * 一次释放的 x/y 动量曲线（官方 motion/coast.ts 的最小实现）：在界内按
 * UIScrollView 的减速率滑行、到边交接给回弹弹簧；越界释放直接弹回。
 */
export function coastCurves(
  from: {x: number; y: number},
  velocity: {x?: number; y?: number},
  bounds?: Partial<Record<'x' | 'y', {min: number; max: number}>>,
): Partial<Record<'x' | 'y', MotionCurve>> {
  const bounce = toSpring(SCROLL_BOUNCE_SPRING);
  const curves: Partial<Record<'x' | 'y', MotionCurve>> = {};
  for (const key of ['x', 'y'] as const) {
    const v0 = velocity[key];
    if (v0 == null || !Number.isFinite(v0)) continue;
    const start = from[key];
    const threshold = 0.05;
    const range = bounds?.[key];
    if (range != null && (start < range.min || start > range.max)) {
      const edge = start < range.min ? range.min : range.max;
      const back = solveSpring(bounce, {from: start, to: edge, velocity: v0});
      curves[key] = settlingCurve(
        back.settleTime(threshold),
        edge,
        t => back.value(t),
        t => back.velocity(t),
      );
      continue;
    }
    const glide = solveDecay({from: start, velocity: v0});
    const edge =
      range == null
        ? null
        : glide.rest < range.min
          ? range.min
          : glide.rest > range.max
            ? range.max
            : null;
    const hit = edge == null ? null : glide.timeToReach(edge);
    if (edge != null && hit != null) {
      const spring = solveSpring(bounce, {
        from: edge,
        to: edge,
        velocity: glide.velocity(hit),
      });
      curves[key] = settlingCurve(
        hit + spring.settleTime(threshold),
        edge,
        t => (t < hit ? glide.value(t) : spring.value(t - hit)),
        t => (t < hit ? glide.velocity(t) : spring.velocity(t - hit)),
      );
    } else if (v0 === 0) {
      curves[key] = settlingCurve(0, start, () => start, () => 0);
    } else {
      curves[key] = settlingCurve(
        glide.settleTime(threshold * 2),
        edge ?? glide.rest,
        t => glide.value(t),
        t => glide.velocity(t),
      );
    }
  }
  return curves;
}

/** 官方 resolveSnapPoint 的最小两点版本（拖拽关闭的提交判定用）。 */
export function nearestSnapIndex(
  points: readonly number[],
  projected: number,
  velocity: number,
): number {
  let best = 0;
  let bestDistance = Infinity;
  for (let i = 0; i < points.length; i++) {
    const point = points[i]!;
    const distance = Math.abs(point - projected);
    const isTie = Math.abs(distance - bestDistance) < 1e-9;
    const isAhead = Math.sign(point - (points[best] ?? point)) === Math.sign(velocity);
    if (distance < bestDistance - 1e-9 || (isTie && isAhead)) {
      best = i;
      bestDistance = distance;
    }
  }
  return best;
}

// ---------------------------------------------------------------------------
// 几何（以下逐行对齐官方 zoomStage.ts）
// ---------------------------------------------------------------------------

export interface StagePoint {
  readonly x: number;
  readonly y: number;
}

/**
 * 把适配盒绕其左上角缩放、并平移 (x, y)：照片点 (u, v)（适配盒坐标）显示在
 * (fit.x + x + u·scale, fit.y + y + v·scale)。
 */
export interface ZoomTransform {
  /** 照片盒相对适配位置的偏移，px。 */
  readonly x: number;
  readonly y: number;
  /** 相对适配尺寸的缩放。 */
  readonly scale: number;
}

export interface ZoomGeometry {
  /** 舞台尺寸，px。 */
  readonly width: number;
  readonly height: number;
  /** 照片在舞台坐标里的适配盒。 */
  readonly fit: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
  readonly minScale: number;
  readonly maxScale: number;
  /** 从适配尺寸双击去到的缩放。 */
  readonly doubleTapScale: number;
}

export const IDENTITY: ZoomTransform = {x: 0, y: 0, scale: 1};

/** 与适配尺寸差多少以内算未缩放。 */
export const ZOOMED_EPSILON = 0.001;

/** 双击至少放大这么多倍；双击（鼠标）与键盘也放大这么多倍。 */
export const ZOOM_STEP = 2;

/** 从适配尺寸双击去到的缩放：填满舞台与 ZOOM_STEP 的较大者。 */
export function doubleTapScaleFor(
  width: number,
  height: number,
  fitWidth: number,
  fitHeight: number,
): number {
  if (!(fitWidth > 0) || !(fitHeight > 0)) return ZOOM_STEP;
  return Math.max(ZOOM_STEP, width / fitWidth, height / fitHeight);
}

/** 最大缩放：一图像像素一设备像素的 maxPixelZoomMultiple 倍，且不小于双击缩放。 */
export function maxScaleFor(
  naturalWidth: number,
  fitWidth: number,
  devicePixelRatio: number,
  doubleTapScale: number,
): number {
  const {maxPixelZoomMultiple} = ZOOM_MEDIA.viewer;
  if (!(fitWidth > 0) || !(naturalWidth > 0) || !(devicePixelRatio > 0)) {
    return doubleTapScale;
  }
  const pixelScale = naturalWidth / (fitWidth * devicePixelRatio);
  return Math.max(doubleTapScale, maxPixelZoomMultiple * pixelScale);
}

/** `transform` 是否显示得比适配尺寸大。 */
export function isZoomed(
  geometry: ZoomGeometry,
  transform: ZoomTransform,
): boolean {
  return transform.scale > geometry.minScale + ZOOMED_EPSILON;
}

interface AxisRange {
  readonly min: number;
  readonly max: number;
}

function axisRange(
  stageSize: number,
  fitStart: number,
  fitSize: number,
  scale: number,
): AxisRange {
  const size = fitSize * scale;
  if (size <= stageSize) {
    const centred = (stageSize - size) / 2 - fitStart;
    return {min: centred, max: centred};
  }
  // `0 - fitStart`，避免样式里出现负零。
  return {min: stageSize - size - fitStart, max: 0 - fitStart};
}

/** 某缩放下照片可静止的偏移范围；该轴小于舞台时居中。 */
export function restRange(
  geometry: ZoomGeometry,
  scale: number,
): {readonly x: AxisRange; readonly y: AxisRange} {
  const {fit} = geometry;
  return {
    x: axisRange(geometry.width, fit.x, fit.width, scale),
    y: axisRange(geometry.height, fit.y, fit.height, scale),
  };
}

/** 离 `transform` 最近、同缩放的静止变换。 */
export function restingTransform(
  geometry: ZoomGeometry,
  transform: ZoomTransform,
): ZoomTransform {
  const range = restRange(geometry, transform.scale);
  return {
    x: Math.min(range.x.max, Math.max(range.x.min, transform.x)),
    y: Math.min(range.y.max, Math.max(range.y.min, transform.y)),
    scale: transform.scale,
  };
}

/** pinch 自己 scale 对应的显示缩放（越界时让位）。 */
export function overshootScale(geometry: ZoomGeometry, scale: number): number {
  const f = ZOOM_MEDIA.overshoot.limitFactor;
  const {minScale: m, maxScale: M} = geometry;
  if (scale > M) return M * (f - ((f - 1) * M) / scale);
  if (scale < m) return m / (f - ((f - 1) * scale) / m);
  return scale;
}

/** 显示 `shown` 的 pinch 自身 scale（overshootScale 的逆）。 */
export function pinchScaleFor(geometry: ZoomGeometry, shown: number): number {
  const f = ZOOM_MEDIA.overshoot.limitFactor;
  const {minScale: m, maxScale: M} = geometry;
  if (shown > M) {
    const gap = f * M - shown;
    return gap > 0 ? ((f - 1) * M * M) / gap : Number.POSITIVE_INFINITY;
  }
  if (shown < m) {
    return Math.max(0, ((f - m / shown) * m) / (f - 1));
  }
  return shown;
}

/**
 * 在 `scale` 下让照片点（由 `from` 放在 `anchor` 下的那个点）显示在 `point` 的变换。
 */
export function transformKeepingPoint(
  geometry: ZoomGeometry,
  from: ZoomTransform,
  anchor: StagePoint,
  point: StagePoint,
  scale: number,
): ZoomTransform {
  const {fit} = geometry;
  const u = (anchor.x - fit.x - from.x) / from.scale;
  const v = (anchor.y - fit.y - from.y) / from.scale;
  return {
    x: point.x - fit.x - u * scale,
    y: point.y - fit.y - v * scale,
    scale,
  };
}

/** 拖拽显示的照片（越界 rubber band，该轴小于舞台时居中）。 */
export function draggedTransform(
  geometry: ZoomGeometry,
  raw: ZoomTransform,
): ZoomTransform {
  const range = restRange(geometry, raw.scale);
  return {
    x:
      range.x.min === range.x.max
        ? range.x.min
        : rubberBandClamp(raw.x, range.x.min, range.x.max, geometry.width),
    y:
      range.y.min === range.y.max
        ? range.y.min
        : rubberBandClamp(raw.y, range.y.min, range.y.max, geometry.height),
    scale: raw.scale,
  };
}

/** draggedTransform 的逆：显示值背后的指针原始位移。 */
export function rawForDragged(
  geometry: ZoomGeometry,
  shown: ZoomTransform,
): ZoomTransform {
  const range = restRange(geometry, shown.scale);
  return {
    x:
      range.x.min === range.x.max
        ? shown.x
        : rubberBandUnclamp(shown.x, range.x.min, range.x.max, geometry.width),
    y:
      range.y.min === range.y.max
        ? shown.y
        : rubberBandUnclamp(shown.y, range.y.min, range.y.max, geometry.height),
    scale: shown.scale,
  };
}

/** 双击在 `point` 处从 `from` 去到的静止变换（未缩放时放大，已缩放时回适配）。 */
export function doubleTapTarget(
  geometry: ZoomGeometry,
  from: ZoomTransform,
  point: StagePoint,
): ZoomTransform {
  if (isZoomed(geometry, from)) {
    return restingTransform(geometry, {...IDENTITY, scale: geometry.minScale});
  }
  const scale = Math.min(
    geometry.maxScale,
    Math.max(geometry.minScale, geometry.doubleTapScale),
  );
  return restingTransform(
    geometry,
    transformKeepingPoint(geometry, from, point, point, scale),
  );
}

/** 释放去到的静止变换：界内保持，越界回到限制并保持最后质心下的点。 */
export function releaseTarget(
  geometry: ZoomGeometry,
  shown: ZoomTransform,
  centroid: StagePoint,
): ZoomTransform {
  const limit = Math.min(
    geometry.maxScale,
    Math.max(geometry.minScale, shown.scale),
  );
  if (limit === shown.scale) return shown;
  return restingTransform(
    geometry,
    transformKeepingPoint(geometry, shown, centroid, centroid, limit),
  );
}

/** Enter / Space / `+` 从 `from` 去哪：按 ZOOM_STEP 绕舞台中心，或回适配。 */
export function releasedZoomTarget(
  geometry: ZoomGeometry,
  from: ZoomTransform,
): ZoomTransform {
  return doubleClickTarget(geometry, from, {
    x: geometry.width / 2,
    y: geometry.height / 2,
  });
}

/** 鼠标双击在 `point` 处从 `from` 去哪（固定 ZOOM_STEP 倍）。 */
export function doubleClickTarget(
  geometry: ZoomGeometry,
  from: ZoomTransform,
  point: StagePoint,
): ZoomTransform {
  return doubleTapTarget({...geometry, doubleTapScale: ZOOM_STEP}, from, point);
}

/** 键盘平移 (dx, dy) 后的静止变换。 */
export function pannedBy(
  geometry: ZoomGeometry,
  from: ZoomTransform,
  dx: number,
  dy: number,
): ZoomTransform {
  return restingTransform(geometry, {
    x: from.x + dx,
    y: from.y + dy,
    scale: from.scale,
  });
}

/** 舞台尺寸变化（旋转）后显示同一照片点的变换：屏幕尺寸不变。 */
export function transformForResize(
  before: ZoomGeometry,
  after: ZoomGeometry,
  transform: ZoomTransform,
): ZoomTransform {
  if (!isZoomed(before, transform)) {
    return {...IDENTITY, scale: after.minScale};
  }
  const ratio = after.fit.width > 0 ? before.fit.width / after.fit.width : 1;
  const scale = Math.min(
    after.maxScale,
    Math.max(after.minScale, transform.scale * ratio),
  );
  const u =
    (before.width / 2 - before.fit.x - transform.x) /
    transform.scale /
    before.fit.width;
  const v =
    (before.height / 2 - before.fit.y - transform.y) /
    transform.scale /
    before.fit.height;
  return restingTransform(after, {
    x: after.width / 2 - after.fit.x - u * after.fit.width * scale,
    y: after.height / 2 - after.fit.y - v * after.fit.height * scale,
    scale,
  });
}

// ---------------------------------------------------------------------------
// 拖拽关闭（Photos）
// ---------------------------------------------------------------------------

/** 拖拽关闭中的照片：中心跟指针 (dx, dy)，按下行位移²缩小。 */
export function dismissTransform(
  geometry: ZoomGeometry,
  dx: number,
  dy: number,
): ZoomTransform {
  const travel = Math.max(0, dy);
  const scale = Math.max(
    0,
    1 - ZOOM_MEDIA.dismiss.scalePerTravelSquared * travel * travel,
  );
  return {
    x: dx + ((1 - scale) * geometry.fit.width) / 2,
    y: dy + ((1 - scale) * geometry.fit.height) / 2,
    scale,
  };
}

/** 拖拽下行位移对应的遮罩不透明度。 */
export function dismissBackdropAlpha(travel: number): number {
  const t = Math.max(0, travel);
  return Math.min(
    1,
    Math.max(0, 1 - ZOOM_MEDIA.dismiss.backdropAlphaPerTravelSquared * t * t),
  );
}

/** 拖拽位移对应的控件与邻页不透明度。 */
export function dismissChromeAlpha(travel: number): number {
  const {chromeAlphaPerPoint, chromeFadeStart} = ZOOM_MEDIA.dismiss;
  return Math.min(
    1,
    Math.max(0, 1 - chromeAlphaPerPoint * (travel - chromeFadeStart)),
  );
}

/**
 * 释放的拖拽关闭是否提交：由 Core 的释放规则决定（投射滑行 + 向回释放取消）。
 * 两点 [0, 2·cancelTravel] 的中点是 cancelTravel。
 */
export function dismissCommits(travel: number, velocityY: number): boolean {
  const {cancelTravel} = ZOOM_MEDIA.dismiss;
  const projected = travel + projectDistance(velocityY, dismissProjectionRate());
  const index = nearestSnapIndex([0, 2 * cancelTravel], projected, velocityY);
  // 向回释放（速度朝起点）取消。
  if (velocityY !== 0 && Math.sign(velocityY) === Math.sign(0 - travel)) {
    return false;
  }
  return index === 1;
}

/** 已关闭照片无缩略图可回时直落下去：顶边越过 bottom（舞台 px）。 */
export function dismissExitY(
  geometry: ZoomGeometry,
  shown: ZoomTransform,
  bottom: number = geometry.height,
): number {
  return (
    Math.max(shown.y, Math.max(bottom, geometry.height) - geometry.fit.y) + 1
  );
}

/** 计算 dismissCommits 的投射率（官方 rateForProjection 的等价）。 */
export function dismissProjectionRate(): number {
  const seconds = ZOOM_MEDIA.dismiss.projectionRate / (1 - ZOOM_MEDIA.dismiss.projectionRate) / 1000;
  const ms = seconds * 1000;
  return ms / (1 + ms);
}
