// Copyright (c) Meta Platforms, Inc. and affiliates.
// 对应 @astryxdesign/core@0.7.17 src/Avatar/index.ts 的导出集合。

/**
 * @file Avatar 家族导出
 * @position Avatar 子路径入口；与官方导出集合一致，并提供复合挂载
 *   `Avatar.StatusDot`（官方以具名导出使用，Vue 额外提供对象命名空间写法）。
 */

import Avatar from './Avatar.vue';
import AvatarStatusDot from './AvatarStatusDot.vue';

// 官方组件本身没有静态子组件属性；Vue 版按契约提供复合挂载，便于
// `<Avatar.StatusDot />` 写法与 React 侧的迁移直觉一致。
type AvatarStatics = typeof Avatar & {StatusDot: typeof AvatarStatusDot};
const AvatarWithStatics: AvatarStatics = Object.assign(Avatar, {StatusDot: AvatarStatusDot});

export {AvatarWithStatics as Avatar};
export type {
  AvatarProps,
  AvatarShape,
  AvatarSize,
} from './Avatar.types';
export {resolveSize} from './Avatar.types';

export {default as AvatarStatusDot} from './AvatarStatusDot.vue';
export type {
  AvatarStatusDotProps,
  AvatarStatusDotVariant,
} from './AvatarStatusDot.types';

/**
 * AvatarStatusDot 的可扩展 variant 映射。
 *
 * 主题包可通过 TypeScript module augmentation 增加自定义 variant：
 * @example
 * ```ts
 * declare module '@syntrofic/core/Avatar' {
 *   interface AvatarStatusDotVariantMap {
 *     'away': true;
 *   }
 * }
 * ```
 *
 * 自定义 variant 不渲染内置背景色、墨色与形状 glyph —— 主题必须提供填充色，
 * 并在传 icon 时提供 color；还应提供非颜色的标记（WCAG 1.4.1）。
 */
export interface AvatarStatusDotVariantMap {
  success: true;
  neutral: true;
  error: true;
}
