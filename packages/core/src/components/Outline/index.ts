// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Outline/index.ts

/**
 * @file index.ts
 * @input Outline 组件、类型与 outline 工具
 * @output Outline 模块公开入口（对应官方 `src/Outline/index.ts` 的导出集合）
 * @position `@syntrofic/core/Outline` 子路径入口。
 */

export {default as Outline} from './Outline.vue';
export type {OutlineProps, OutlineItem, OutlineDensity} from './Outline.types';
export {useOutlineFromDOM} from './useOutlineFromDOM';
export {parseOutlineFromMarkdown} from './parseOutlineFromMarkdown';
export type {ParseOutlineFromMarkdownOptions} from './parseOutlineFromMarkdown';
export {useOutlineFromMarkdown} from './useOutlineFromMarkdown';
