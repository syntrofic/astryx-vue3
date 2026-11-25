// Copyright (c) Meta Platforms, Inc. and affiliates.
// 对齐 @astryxdesign/core@0.7.17 src/Lightbox/index.ts 的导出集合

/**
 * @file index.ts
 * @output Lightbox / useLightbox 与全部公开类型（LightboxProps、LightboxMedia、
 *   LightboxMediaType、UseLightboxOptions、UseLightboxReturn）
 * @position 组件入口；由 packages/core/src/index.ts 统一 re-export（Lead 维护）。
 *
 * Vue 增补：`LightboxElementProps` —— `useLightbox().lightboxProps` 的精确类型
 * （官方没有该字段；官方 `element: ReactNode` 在 Vue 拆成 props 绑定面 + VNode，
 * 见 Lightbox.types.ts / README）。
 */

export {default as Lightbox} from './Lightbox.vue';
export {useLightbox} from './useLightbox';
export type {
  LightboxCaption,
  LightboxElementProps,
  LightboxMedia,
  LightboxMediaType,
  LightboxOptions,
  LightboxProps,
  UseLightboxOptions,
  UseLightboxReturn,
} from './Lightbox.types';
