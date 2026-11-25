// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Avatar/AvatarSizeContext.ts +
//   src/Avatar/AvatarStatusLabelContext.ts

/**
 * @file Avatar.context.ts
 * @output AvatarSizeContext / useAvatarSize / AvatarStatusLabelContext / AvatarStatusLabelTarget
 * @position Avatar 内部上下文：向子树广播已解析的数值尺寸，并接收状态点上报的标签。
 *
 * 官方用 `createLayerScopedContext`（Layer 作用域）与 `createSharedContext`
 * （跨 portal 共享）实现；这两个机制尚未移植。Vue 版用普通 `provide`/`inject`：
 * - 尺寸：provide 一个 computed，子树在渲染时读取最新值；
 * - 状态标签：provide 一个 `shallowReactive` 可变盒子，状态点在自身 setup 中写入，
 *   与官方「commit 阶段写 ref、不额外渲染」语义等价（Vue 里写入会做一次依赖
 *   派发，随后父组件按最新标签重算可访问名）。
 */

import {createLayerScopedContext} from '../Layer/layerScopedContext';
import {
  computed,
  inject,
  type ComputedRef,
  type InjectionKey,
  type MaybeRefOrGetter,
  toValue,
} from 'vue';

/** 默认数值尺寸（官方 AvatarSizeContext 的默认值，对应 `md` = 36px）。 */
export const DEFAULT_AVATAR_SIZE = 36;

/** 已解析的数值尺寸（px）。 */
export const AvatarSizeContext = createLayerScopedContext<MaybeRefOrGetter<number>>(
  'AvatarSizeContext',
  1,
  DEFAULT_AVATAR_SIZE,
);

/** 读取祖先 Avatar 的数值尺寸；不在 Avatar 内时返回官方默认值 36。 */
export function useAvatarSize(): ComputedRef<number> {
  const provided = inject(AvatarSizeContext, null);
  return computed(() => (provided == null ? DEFAULT_AVATAR_SIZE : toValue(provided)));
}

/**
 * 状态元素向 Avatar 写入自身标签的「盒子」。
 *
 * `label` 由状态点在自身挂载时写入；Avatar 读取它并合成可访问名。
 * 直接传 `AvatarStatusDot` 时 Avatar 还会在渲染期从插槽 vnode 上内省 `label`
 * （对应官方 `getStatusLabel`），两层结果一致。
 */
export interface AvatarStatusLabelTarget {
  label: string | undefined;
}

/** 状态标签上报上下文；不在 Avatar 内时为 null。 */
export const AvatarStatusLabelContext: InjectionKey<AvatarStatusLabelTarget> =
  Symbol('astryx.AvatarStatusLabelContext');

/** 读取祖先 Avatar 的状态标签盒子；独立使用时返回 null。 */
export function useAvatarStatusLabelTarget(): AvatarStatusLabelTarget | null {
  return inject(AvatarStatusLabelContext, null);
}
