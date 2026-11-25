// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/linearEasing.ts

/**
 * @file linearEasing.ts
 * @input 时长与「每时刻完成了多少比例」
 * @output `linearEasing`（CSS `linear()` 文本）与 `sampleCount`
 * @position motion 内核的纯数学层；无 DOM、无 Vue、SSR 安全
 */

/** 采样率：60Hz 每帧一个。 */
const SAMPLES_PER_SECOND = 60;

/** `durationMs` 覆盖多少个采样（含两端，至少 2）。 */
export function sampleCount(durationMs: number): number {
  return Math.max(2, Math.ceil((durationMs / 1000) * SAMPLES_PER_SECOND) + 1);
}

/**
 * `durationMs` 内 `done` 的轨迹，作为 CSS `linear()` easing 文本。
 * `done(t)` 是 t ms 时完成的比例。
 */
export function linearEasing(
  durationMs: number,
  done: (t: number) => number,
): string {
  const count = sampleCount(durationMs);
  const stops: string[] = [];
  for (let i = 0; i < count; i++) {
    const value = done((i / (count - 1)) * durationMs);
    stops.push(String(Math.round(value * 10000) / 10000));
  }
  return `linear(${stops.join(', ')})`;
}
