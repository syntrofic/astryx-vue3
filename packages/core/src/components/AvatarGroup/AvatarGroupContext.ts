// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/AvatarGroup/AvatarGroupContext.ts

/**
 * @file AvatarGroupContext.ts
 * @output AvatarGroupContext / AvatarGroupContextValue / useAvatarGroup
 * @position AvatarGroup 向子树广播尺寸/形状/重叠量的上下文；Avatar 与
 *   AvatarGroupOverflow 用它做组感知布局。
 *
 * 官方用 `createLayerScopedContext`（Layer 作用域）；Vue 版用普通 `provide` +
 * computed 值（组 props 变化时成员自动跟随）。
 */

import {createLayerScopedContext} from '../Layer/layerScopedContext';
import {
  computed,
  inject,
  toValue,
  type ComputedRef,
  type MaybeRefOrGetter,
} from 'vue';
import type {AvatarShape, AvatarSize} from '../Avatar';

export interface AvatarGroupContextValue {
  /** 组统一尺寸（覆盖每个子 Avatar 自己的 size）。 */
  size: AvatarSize;
  /** 组统一形状（覆盖每个子 Avatar 自己的 shape）。 */
  shape: AvatarShape;
  /** 相邻头像的重叠量（px，正数；使用时取负 margin）。 */
  overlap: number;
  /** 已解析的数值尺寸（px）。 */
  numericSize: number;
}

export const AvatarGroupContext = createLayerScopedContext<MaybeRefOrGetter<AvatarGroupContextValue | null>>(
  'AvatarGroupContext',
  1,
  null,
);

/** 读取最近的 AvatarGroup 上下文；不在组内返回 null。 */
export function useAvatarGroup(): ComputedRef<AvatarGroupContextValue | null> {
  const provided = inject(AvatarGroupContext, null);
  return computed(() => (provided == null ? null : toValue(provided)));
}
