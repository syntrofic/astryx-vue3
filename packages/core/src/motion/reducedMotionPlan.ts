// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/reducedMotionPlan.ts（282 行，逐函数等价）

/**
 * @file reducedMotionPlan.ts
 * @input 一次调用的目标值，以及 animator 透明度状态的只读视图
 * @output `planReducedMotion`、`TRAVEL_PROPERTIES` 与计划类型
 * @position animator 的 Reduce Motion 规划器：一次调用在 Reduce Motion 下变成什么。
 *   政策见 animator.ts 的头部（design:reduced-motion DR1–DR4）。
 *
 * `fade`（粗主指针，或触摸拖拽的释放）时，调用变成 opacity-only 交叉淡化，位移在
 * 元素透明时落位：进入从 0 落位并淡入；退场原地淡出后再落位；其他带位移的调用
 * 先淡出、落位、再淡入。无 `fade` 时全部立即落位。没有调用拥有 opacity 时，dip 或
 * 按角色淡出会从元素自身的（样式表）opacity 出发并回到它，规划器把它报告为
 * `borrowed`。规划器是纯函数：只通过 `ReducedMotionView` 读 animator，返回要写什么。
 */

import type {MotionProperty} from './animator';
import {reducedMotionCrossFade} from './uikit/timing';

/** 移动元素而不是淡出元素的属性。 */
export const TRAVEL_PROPERTIES: ReadonlyArray<MotionProperty> = [
  'x',
  'y',
  'rotate',
  'scaleX',
  'scaleY',
];

/** opacity 淡化的一帧：调用开始后多少 ms、值。 */
export interface FadePoint {
  readonly at: number;
  readonly value: number;
}

/** 稍后在元素透明时写入的位移。 */
export interface PlannedLanding {
  /** 调用开始后多少 ms。 */
  readonly at: number;
  readonly values: Map<MotionProperty, number>;
  /** 落位后跟随的淡入（dip）；`isBorrowed` 表示回到样式表 opacity，结束后归它所有。 */
  fadeIn: {
    readonly to: number;
    readonly ms: number;
    readonly isBorrowed?: boolean;
  } | null;
  /** 落位时写入的 opacity（按角色退场）。 */
  restore: number | null;
  /** restore 回到样式表 opacity（没有调用拥有 opacity）：样式表重新拥有它。 */
  restoreIsBorrowed?: boolean;
}

/** 规划器在调用时刻读到的 animator 状态。 */
export interface ReducedMotionView {
  valueAt(property: MotionProperty, time: number): number;
  /** opacity 正前往的值（运行中淡化的终点，否则它的值）。 */
  opacityHeading(): number;
  /** 元素自身的（样式表）opacity。 */
  ownOpacity(): number;
  /** animator 是否自己写元素 opacity。 */
  writesOwnOpacity(): boolean;
  /** 运行中 dip 借用的样式表 opacity（如果有）。 */
  readonly borrowedOpacity: number | null;
  readonly hasOpacityCurve: boolean;
  readonly restingOpacity: number;
  /** 更早调用的位移是否仍在等待落位。 */
  readonly hasPendingLanding: boolean;
  /** 更早 dip 的淡入是否仍在等待落位。 */
  readonly hasWaitingDip: boolean;
}

/** Reduce Motion 让一次调用变成什么。 */
export interface ReducedMotionPlan {
  /** 立即写入、无曲线的属性。 */
  readonly atOnce: MotionProperty[];
  /** 淡化，调用淡出时（多点）。 */
  readonly opacityFade: FadePoint[] | null;
  /** 在落位写入前保持原值的属性。 */
  readonly holds: Partial<Record<MotionProperty, number>>;
  readonly landing: PlannedLanding | null;
  /** dip 借用的样式表 opacity（没有调用拥有 opacity）。 */
  readonly borrowed?: number | null;
  /** 调用加入等待中的 dip：只给出 dip 返回的 opacity，不移动任何东西。 */
  readonly joins?: boolean;
}

/** 没有调用改过的 opacity。 */
const IDENTITY_OPACITY = 1;

/**
 * 规划一次调用在 Reduce Motion 下的行为：`fade` 时为 opacity-only 交叉淡化且位移
 * 在透明时落位；否则全部立即。`role` 给不命名 opacity 的调用定方向（`crossfadeAs`）。
 */
export function planReducedMotion(
  view: ReducedMotionView,
  time: number,
  targets: Partial<Record<MotionProperty, number>>,
  properties: ReadonlyArray<MotionProperty>,
  fade: boolean,
  role?: 'entrance' | 'exit',
): ReducedMotionPlan {
  const holds: Partial<Record<MotionProperty, number>> = {};
  if (!fade) {
    return {atOnce: [...properties], opacityFade: null, holds, landing: null};
  }
  const atOnce = properties.filter(property =>
    TRAVEL_PROPERTIES.includes(property),
  );
  const opacityNow = view.valueAt('opacity', time);
  // 调用没命名的淡化保持原方向继续。
  const opacityTo = targets.opacity ?? view.opacityHeading();
  const travel = properties.filter(
    property =>
      TRAVEL_PROPERTIES.includes(property) &&
      Math.abs((targets[property] as number) - view.valueAt(property, time)) >
        1e-9,
  );
  // 只有调用自己的 opacity（或它的角色）让它成为进入/退场：没命名的淡化
  //（例如仍在运行的 dip）不算。
  const named = targets.opacity != null;
  let entering = named && opacityTo > opacityNow + 1e-6;
  let leaving = named && opacityTo < opacityNow - 1e-6;
  let fadeFrom = opacityNow;
  let fadeTo = opacityTo;
  let restore: number | null = null;
  // 没有调用拥有 opacity 时，按角色淡出从元素自身 opacity 出发或回到它，如 dip。
  const roleBorrow =
    role != null &&
    !named &&
    view.borrowedOpacity == null &&
    !view.hasOpacityCurve &&
    view.restingOpacity === IDENTITY_OPACITY &&
    !view.writesOwnOpacity()
      ? view.ownOpacity()
      : null;
  if (!entering && !leaving && role === 'entrance') {
    entering = true;
    fadeFrom = view.hasOpacityCurve ? opacityNow : 0;
    fadeTo = roleBorrow ?? opacityTo;
  } else if (!entering && !leaving && role === 'exit') {
    leaving = true;
    fadeFrom = roleBorrow ?? opacityNow;
    fadeTo = 0;
    restore = roleBorrow ?? opacityTo;
  }
  // 仍在等待落位的位移（更早 dip 的）在这次调用的不可见时刻落位，绝不在元素可见时。
  const pending = view.hasPendingLanding;
  const ms = reducedMotionCrossFade.durationMs;
  const landsLater = (
    at: number,
    fadeIn: PlannedLanding['fadeIn'],
  ): PlannedLanding => {
    const values = new Map<MotionProperty, number>();
    for (const property of travel) {
      holds[property] = view.valueAt(property, time);
      values.set(property, targets[property] as number);
    }
    return {
      at,
      values,
      fadeIn,
      restore,
      ...(roleBorrow != null && restore != null
        ? {restoreIsBorrowed: true}
        : {}),
    };
  };
  // 命名了等待中 dip 的返回 opacity、且没有位移的调用加入那个 dip：淡化照原样
  // 进行，调用在 dip 结束时落定。
  if (
    named &&
    view.hasWaitingDip &&
    !properties.some(property => TRAVEL_PROPERTIES.includes(property)) &&
    Math.abs(opacityTo - view.opacityHeading()) < 1e-6
  ) {
    return {atOnce: [], opacityFade: null, holds, landing: null, joins: true};
  }
  // 位移只在元素透明时落位（DR1、DR2）：从可见开始的进入、以可见结束的退场，
  // 若带位移或等待中的落位，则改为 dip。
  const carries = travel.length > 0 || pending;
  if (entering && !pending && (!carries || fadeFrom <= 1e-6)) {
    return {
      atOnce,
      opacityFade: [
        {at: 0, value: fadeFrom},
        {at: ms, value: fadeTo},
      ],
      holds,
      landing: null,
      borrowed: roleBorrow,
    };
  }
  if (leaving && (!carries || fadeTo <= 1e-6)) {
    const opacityFade = [
      {at: 0, value: fadeFrom},
      {at: ms, value: fadeTo},
    ];
    return {
      atOnce,
      opacityFade,
      holds,
      landing:
        travel.length > 0 || restore != null || pending
          ? landsLater(ms, null)
          : null,
    };
  }
  if (carries) {
    // dip：淡出、透明时落位、再淡入。没有调用拥有 opacity 时从元素自身的
    //（样式表）opacity 出发并回到它，而不是模型的 1。
    const priorBorrow = view.borrowedOpacity;
    const ownsOpacity =
      named ||
      (priorBorrow == null &&
        (view.hasOpacityCurve ||
          view.restingOpacity !== IDENTITY_OPACITY ||
          view.writesOwnOpacity()));
    const borrowed = ownsOpacity ? null : (priorBorrow ?? view.ownOpacity());
    if (borrowed != null && borrowed <= 1e-6) {
      // 样式表把元素藏起来时不借任何东西：不可见，位移立即落位、无 dip。
      return {atOnce, opacityFade: null, holds, landing: null};
    }
    const opacityFade = [
      {
        at: 0,
        value: view.hasOpacityCurve ? opacityNow : (borrowed ?? opacityNow),
      },
      {at: ms / 2, value: 0},
    ];
    const landing = landsLater(ms / 2, {
      to: borrowed ?? opacityTo,
      ms: ms / 2,
      isBorrowed: borrowed != null,
    });
    return {atOnce, opacityFade, holds, landing, borrowed};
  }
  return {
    atOnce: 'opacity' in targets ? [...atOnce, 'opacity'] : atOnce,
    opacityFade: null,
    holds,
    landing: null,
  };
}
