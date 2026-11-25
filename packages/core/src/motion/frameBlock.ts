// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/frameBlock.ts（16 行，逐字）

/**
 * @file frameBlock.ts
 * @input 无
 * @output `LATE_START_MS`
 * @position motion 模块对主线程阻塞的共同度量。
 */

/**
 * 任务超出帧、或超出它第一次从静止的调用多久才算阻塞：60Hz 下两帧。浏览器起始
 * 时间是帧时间，而任务结束是实时时钟，所以只有比一帧加任务自身长度更长的阻塞
 * 才能从量化中区分出来。
 */
export const LATE_START_MS = 34;
