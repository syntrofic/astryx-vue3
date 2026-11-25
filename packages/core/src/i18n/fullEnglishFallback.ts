// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/i18n/fullEnglishFallback.ts

/**
 * @file fullEnglishFallback.ts
 * @input 生成的英文运行时 catalog（generated-locales/en.generated）
 * @output registerFullEnglishFallback
 * @position 唯一导入整份英文 catalog 的 Core 模块。
 *
 * 由可解析任意 Astryx key 的公开路径在模块加载时调用：`useTranslator`、
 * 公开的 `InternationalizationContext`。组件模块只注册自己用到的 key
 * （englishFallback.ts）。
 */

import enCatalog from './generated-locales/en.generated';
import {registerEnglishFallback} from './englishFallback';

/** Make every shipped Astryx key resolve to its English. */
export function registerFullEnglishFallback(): void {
  registerEnglishFallback(enCatalog);
}
