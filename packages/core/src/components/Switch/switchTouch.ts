// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Switch/switchTouch.ts（186 行，逐行对齐）

/**
 * @file switchTouch.ts
 * @input 共享 motion 表 `motion/uikit/switch.ts` 的 UIKit 常量 + 轨道尺寸
 * @output Switch 触摸表现的纯模型：拇指几何、拖拽目标、flip 规则、释放提交、
 *   抬升后可落定的时刻；以及 rubber band 数学
 * @position Switch 触摸表现的纯半边；由 useSwitchTouch.ts 驱动，可无浏览器单测。
 *
 * 位置是拇指相对关态位置（off 端）的偏移，0 … `travel`，沿书写方向；
 * 调用方为 RTL 镜像。数值逐条来自官方 motion/uikit/switch.ts（iOS 26.2 UISwitch）：
 * track 63×28、thumb 37×24、lifted 58×38.333、lift {response .23, ζ .55}、
 * settle {response .5, ζ .7}、minimumLiftMs 235、travel {response .3, ζ 1}、
 * tracking {response .36, ζ 1}、rubberBand {c .55, d 12}、flipDistance 26、
 * wellOn {mass 1, stiffness 85.37720070146501, damping 18.47995678582231}、
 * wellOff {mass 1, stiffness 246.74011002723395, damping 31.41592653589793}。
 */

// 官方 `switchControl` 已在共享 motion 表落地；这里 import + re-export，
// 保持本目录既有调用方（useSwitchTouch / Switch.vue / 测试）的导入路径不变。
export {switchControl} from '../../motion/uikit/switch';
import {switchControl} from '../../motion/uikit/switch';

/** UIScrollView 的 rubber band：手指越界 x 显示为 b（官方 rubberBand.ts）。 */
export function rubberBand(
  overflow: number,
  dimension: number,
  coefficient: number = switchControl.rubberBand.coefficient,
): number {
  if (!(dimension > 0)) return 0;
  const x = Math.abs(overflow);
  const banded = (1 - 1 / ((x * coefficient) / dimension + 1)) * dimension;
  return overflow < 0 ? -banded : banded;
}

/** rubberBand 的逆（±Infinity 在 ±dimension）。 */
export function rubberBandInverse(
  displayed: number,
  dimension: number,
  coefficient: number = switchControl.rubberBand.coefficient,
): number {
  if (!(dimension > 0)) return 0;
  const b = Math.abs(displayed);
  if (b >= dimension) return displayed < 0 ? -Infinity : Infinity;
  const x = ((dimension / coefficient) * b) / (dimension - b);
  return displayed < 0 ? -x : x;
}

/** 把原始值夹到 [min, max]，越界处用 rubber band 显示。 */
export function rubberBandClamp(
  value: number,
  min: number,
  max: number,
  dimension: number,
  coefficient: number = switchControl.rubberBand.coefficient,
): number {
  if (value < min) return min + rubberBand(value - min, dimension, coefficient);
  if (value > max) return max + rubberBand(value - max, dimension, coefficient);
  return value;
}

/** rubberBandClamp 的逆：显示值对应的原始值。 */
export function rubberBandUnclamp(
  displayed: number,
  min: number,
  max: number,
  dimension: number,
  coefficient: number = switchControl.rubberBand.coefficient,
): number {
  if (displayed < min) {
    return min + rubberBandInverse(displayed - min, dimension, coefficient);
  }
  if (displayed > max) {
    return max + rubberBandInverse(displayed - max, dimension, coefficient);
  }
  return displayed;
}

export interface SwitchTouchGeometry {
  readonly trackWidth: number;
  readonly trackHeight: number;
  /** 静止时的拇指，px。 */
  readonly thumbWidth: number;
  readonly thumbHeight: number;
  /** 拇指与轨道上、下、近端的间隙，px。 */
  readonly inset: number;
  /** 拇指在 on 端的偏移，px。 */
  readonly travel: number;
  /** 抬升后的拇指缩放（两轴同值），封顶在一半间隙内。 */
  readonly liftScaleX: number;
  readonly liftScaleY: number;
  /** 拖拽的 rubber band 维度，px。 */
  readonly rubberBandDimension: number;
  /** 手指朝另一端走过多少才 flip，px。 */
  readonly flipDistance: number;
}

const [UIKIT_TRACK_WIDTH, UIKIT_TRACK_HEIGHT] = switchControl.trackSize;
const [UIKIT_THUMB_WIDTH, UIKIT_THUMB_HEIGHT] = switchControl.thumbSize;
const [LIFTED_WIDTH, LIFTED_HEIGHT] = switchControl.liftedThumbSize;

/** 给定轨道尺寸的拇指几何（有实测拇指盒时用实测值，否则 UIKit 比例）。 */
export function switchTouchGeometry(
  trackWidth: number,
  trackHeight: number,
  thumb?: {readonly width: number; readonly height: number},
): SwitchTouchGeometry {
  const thumbHeight =
    thumb?.height ?? (trackHeight * UIKIT_THUMB_HEIGHT) / UIKIT_TRACK_HEIGHT;
  const thumbWidth =
    thumb?.width ?? (trackWidth * UIKIT_THUMB_WIDTH) / UIKIT_TRACK_WIDTH;
  const inset = Math.max(0, (trackHeight - thumbHeight) / 2);
  const liftScale = Math.max(
    1,
    Math.min(
      LIFTED_WIDTH / UIKIT_THUMB_WIDTH,
      LIFTED_HEIGHT / UIKIT_THUMB_HEIGHT,
      thumbWidth > 0 ? 1 + inset / thumbWidth : 1,
      thumbHeight > 0 ? 1 + inset / thumbHeight : 1,
    ),
  );
  const liftGrowth = (thumbWidth * (liftScale - 1)) / 2;
  return {
    trackWidth,
    trackHeight,
    thumbWidth,
    thumbHeight,
    inset,
    travel: Math.max(0, trackWidth - thumbWidth - 2 * inset),
    liftScaleX: liftScale,
    liftScaleY: liftScale,
    rubberBandDimension: Math.max(
      0,
      Math.min(
        (switchControl.rubberBand.dimension * trackHeight) / UIKIT_TRACK_HEIGHT,
        inset - liftGrowth,
      ),
    ),
    flipDistance: Math.max(0, trackWidth - thumbWidth),
  };
}

/**
 * 拖拽把拇指目标放在哪：落点偏移 + 手指位移，再对两端 rubber band。
 * `start` 是手指落下时拇指在屏幕上的偏移（飞行中或已 banded），先反 banded，
 * 所以抓住移动中的拇指不会跳。
 */
export function dragTarget(
  start: number,
  translation: number,
  geometry: SwitchTouchGeometry,
): number {
  const {travel, rubberBandDimension} = geometry;
  const coefficient = switchControl.rubberBand.coefficient;
  const raw =
    rubberBandUnclamp(start, 0, travel, rubberBandDimension, coefficient) +
    translation;
  return rubberBandClamp(raw, 0, travel, rubberBandDimension, coefficient);
}

/** 一次拖拽的 flip 状态：显示哪一侧、怎么到的那里。 */
export interface SwitchFlip {
  /** 手指落下时的值。 */
  readonly startedOn: boolean;
  readonly isVisuallyOn: boolean;
  /** 上一个事件手指越过了 `flipDistance`：下一个事件 flip。 */
  readonly isArmed: boolean;
  /** 本次拖拽至少 flip 过一次。 */
  readonly didFlip: boolean;
}

export function startFlip(isOn: boolean): SwitchFlip {
  return {startedOn: isOn, isVisuallyOn: isOn, isArmed: false, didFlip: false};
}

/**
 * 拖拽的一个触摸事件。`translation` 是手指自落点沿书写方向的位移
 * （朝 on 端为正）。
 */
export function stepFlip(
  flip: SwitchFlip,
  translation: number,
  geometry: SwitchTouchGeometry,
): SwitchFlip {
  // 朝另一端走：off 时向右，on 时向左。
  const toward = flip.startedOn ? -translation : translation;
  if (flip.isVisuallyOn !== flip.startedOn) {
    return toward < 0
      ? {...flip, isVisuallyOn: flip.startedOn, isArmed: false}
      : flip;
  }
  const isPast = toward >= geometry.flipDistance;
  if (flip.isArmed && isPast) {
    return {
      ...flip,
      isVisuallyOn: !flip.startedOn,
      isArmed: false,
      didFlip: true,
    };
  }
  return isPast === flip.isArmed ? flip : {...flip, isArmed: isPast};
}

/**
 * 释放提交什么：拖拽 flip 到的一侧；没 flip 时是当前值的另一侧（手指在哪里抬起
 * 都一样）。滑出后抬起也切换，与 UISwitch 一致；切换可逆，误触再点一下就回来。
 */
export function commitOnRelease(
  flip: SwitchFlip | null,
  isOn: boolean,
): boolean {
  return flip?.didFlip === true ? flip.isVisuallyOn : !isOn;
}

/**
 * 抬升的拇指标可落定的时刻（document timeline，ms）：释放时刻，但不早于
 * 抬升后 minimumLiftMs。
 */
export function settleTime(
  releaseTime: number,
  liftTime: number,
  minimumLiftMs: number = switchControl.minimumLiftMs,
): number {
  return Math.max(releaseTime, liftTime + minimumLiftMs);
}
