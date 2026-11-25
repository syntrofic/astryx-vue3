// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Link/index.ts

/**
 * @file Link 家族导出
 * @position Link 子路径入口；与官方导出集合一致。
 */

// 官方共享 interactionOverlay 的按压声明（见 pressOverlay.css 文件头）。
import './pressOverlay.css';

export {default as Link} from './Link.vue';
export type {LinkProps} from './Link.types';

export {default as LinkProvider} from './LinkProvider.vue';
export type {LinkProviderProps} from './Link.types';

export {useLinkComponent} from './useLinkComponent';

export type {LinkComponentType} from './Link.types';

export {useLinkify} from './useLinkify';
export type {LinkifyPattern, UseLinkifyOptions} from './useLinkify';
