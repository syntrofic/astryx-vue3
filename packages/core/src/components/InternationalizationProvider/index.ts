// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/i18n/index.ts（组件部分）

/**
 * @file index.ts
 * @output InternationalizationProvider 组件 + props 类型
 * @position i18n Provider 的组件入口。hooks/helpers/types 的公开面在
 *   `packages/core/src/i18n/index.ts`（由根 barrel 再导出；本文件不重复导出，
 *   避免 gen-index 的同名导出消歧）。
 */

export {default as InternationalizationProvider} from './InternationalizationProvider.vue';
export type {InternationalizationProviderProps} from './InternationalizationProvider.types';
