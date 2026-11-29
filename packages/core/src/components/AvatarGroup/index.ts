// Copyright (c) Meta Platforms, Inc. and affiliates.
// 对应 @astryxdesign/core@0.7.17 src/AvatarGroup/index.ts 的导出集合。

/**
 * @file AvatarGroup 家族导出
 * @position AvatarGroup 子路径入口；与官方导出集合一致，并提供复合挂载
 *   `AvatarGroup.Overflow`（Vue 额外便利写法）。
 */

import AvatarGroup from './AvatarGroup.vue';
import AvatarGroupOverflow from './AvatarGroupOverflow.vue';

type AvatarGroupStatics = typeof AvatarGroup & {Overflow: typeof AvatarGroupOverflow};
const AvatarGroupWithStatics: AvatarGroupStatics = Object.assign(AvatarGroup, {
  Overflow: AvatarGroupOverflow,
});

export {AvatarGroupWithStatics as AvatarGroup};
export type {AvatarGroupProps} from './AvatarGroup.types';

export {default as AvatarGroupOverflow} from './AvatarGroupOverflow.vue';
export type {AvatarGroupOverflowProps} from './AvatarGroupOverflow.types';

export {useAvatarGroup} from './AvatarGroupContext';
export type {AvatarGroupContextValue} from './AvatarGroupContext';
