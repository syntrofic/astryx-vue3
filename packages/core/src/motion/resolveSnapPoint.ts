// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/resolveSnapPoint.ts（194 行，逐函数等价）

/**
 * @file resolveSnapPoint.ts
 * @input 一次释放（某轴的位置与速度）、可落点、释放策略阈值
 * @output `resolveSnapPoint`：释放落在哪个 snap point，及判定用的投影静止位置
 * @position motion foundation 的释放策略，建立在 `selectSnapPoint`（projection.ts，
 *   纯数学）之上。纯函数；内部模块（不从包入口导出）。
 *
 * - 慢释放落在投影静止位置最近的 snap point：位置，或带 `projection` 时的
 *   「位置 + 按速度 coast 的距离」。低于 `projection.minSpeed` 不投影。
 * - flick（`flickThreshold` 以上）至少落在运动方向的下一个 snap point，或投影更远
 *   时投影最近的点。距位置 `tolerance` 内的点算已到达；`flickPastProjection` 时落
 *   在投影处或之后的第一个点。
 * - 带 `start`（拖拽起点）时，朝起点方向回拉的释放取消并回到离 `start` 最近的点。
 * - 带 `fromIndex`+`maxSteps` 时一次释放最多跨 `maxSteps` 个点。
 *
 * Snap points 按轴升序，速度单位/秒（朝更大位置为正）。
 */

import {selectSnapPoint} from './projection';

/** 释放落点。 */
export interface SnapPointRelease {
  readonly index: number;
  /** 判定用的静止位置（无投影时即手指位置）。 */
  readonly projected: number;
}

/** 释放的投影策略：判定多远、从哪个速度起。 */
export interface SnapPointProjection {
  /** 投影覆盖释放速度的秒数。 */
  readonly seconds: number;
  /** 低于此速度（单位/秒）不投影（默认 0）。 */
  readonly minSpeed?: number;
}

/** 使投影覆盖 `seconds` 速度的减速率。 */
function rateForProjection(seconds: number): number {
  // WWDC18 投影 coast (v/1000)·r/(1−r)：r/(1−r) = 1000·τ。
  const ms = seconds * 1000;
  return ms / (1 + ms);
}

/** `position` 最近的 snap point 索引（平手取前一个）。 */
function nearestIndex(points: ReadonlyArray<number>, position: number): number {
  let best = 0;
  for (let i = 1; i < points.length; i += 1) {
    if (
      Math.abs((points[i] as number) - position) <
      Math.abs((points[best] as number) - position)
    ) {
      best = i;
    }
  }
  return best;
}

/**
 * 释放落点（见文件头）。示例：snap points 0/300/640，在 300 以 1200px/s 朝 640
 * 释放（flick）：虽投影 420 更近 300，仍去 640。
 */
export function resolveSnapPoint({
  points,
  position,
  velocity,
  flickThreshold,
  tolerance = 0,
  flickPastProjection = false,
  projection,
  start,
  fromIndex,
  maxSteps,
}: {
  /** snap point 位置，升序。 */
  points: ReadonlyArray<number>;
  position: number;
  velocity: number;
  /** 从该速度（单位/秒）起算 flick。 */
  flickThreshold: number;
  /** 距位置这么近的 snap point 算被 flick 到达。 */
  tolerance?: number;
  /** flick 落在投影处或之后的第一个 snap point。 */
  flickPastProjection?: boolean;
  /** 慢释放按投影处判定；缺省按松手处。 */
  projection?: SnapPointProjection;
  /** 拖拽起点：朝它回拉的释放取消到它。 */
  start?: number;
  /** 释放起点处的 snap point（供 maxSteps）。 */
  fromIndex?: number;
  /** 距 `fromIndex` 最多这么多个点。 */
  maxSteps?: number;
}): SnapPointRelease {
  if (points.length === 0) {
    throw new RangeError('resolveSnapPoint needs at least one snap point');
  }
  const projectedVelocity =
    projection == null || Math.abs(velocity) < (projection.minSpeed ?? 0)
      ? 0
      : velocity;
  const choice = selectSnapPoint(points, {
    position,
    velocity: projectedVelocity,
    rate:
      projection == null ? undefined : rateForProjection(projection.seconds),
    fromIndex,
    maxSteps,
  });
  let index = choice.index;
  if (Math.abs(velocity) >= flickThreshold) {
    // flick 至少到运动方向的下一个 snap point。
    let next = -1;
    if (velocity > 0) {
      next = points.findIndex(d => d > position + tolerance);
    } else {
      for (let i = points.length - 1; i >= 0 && next === -1; i -= 1) {
        if ((points[i] as number) < position - tolerance) {
          next = i;
        }
      }
    }
    if (next !== -1 && (velocity > 0 ? next > index : next < index)) {
      index = next;
    }
    if (flickPastProjection) {
      // 投影方向上第一个在投影处或之后的点；投影越过全部则取最后一个。
      const projected = choice.projected;
      let past = velocity > 0 ? points.length - 1 : 0;
      if (velocity > 0) {
        const at = points.findIndex(d => d >= projected - tolerance);
        past = at === -1 ? past : at;
      } else {
        for (let i = points.length - 1; i >= 0; i -= 1) {
          if ((points[i] as number) <= projected + tolerance) {
            past = i;
            break;
          }
        }
      }
      if (velocity > 0 ? past > index : past < index) {
        index = past;
      }
    }
  }
  if (
    start != null &&
    velocity !== 0 &&
    Math.sign(velocity) === Math.sign(start - position)
  ) {
    index = nearestIndex(points, start);
  }
  if (fromIndex != null && maxSteps != null) {
    const from = Math.min(Math.max(fromIndex, 0), points.length - 1);
    index = Math.min(Math.max(index, from - maxSteps), from + maxSteps);
  }
  return {index, projected: choice.projected};
}
