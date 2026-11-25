// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/i18n/publicContext.ts

/**
 * @file publicContext.ts
 * @input translatingContext 的 InternationalizationContext、fullEnglishFallback
 * @output 公开的 InternationalizationContext 导出
 * @position 本包对外的 InternationalizationContext（i18n barrel 再导出）。
 *   与 Core 组件读取的是同一个上下文对象。
 *
 * 应用代码可能用任意 Astryx key 调 `translate`，所以加载公开导出会注册整份
 * 英文 catalog。核心模块直接从 ./InternationalizationContext 取上下文，只注册
 * 自己命名的英文。
 */

import {InternationalizationContext as ProviderContext} from './translatingContext';
import {registerFullEnglishFallback} from './fullEnglishFallback';

registerFullEnglishFallback();

export const InternationalizationContext: typeof ProviderContext =
  ProviderContext;
