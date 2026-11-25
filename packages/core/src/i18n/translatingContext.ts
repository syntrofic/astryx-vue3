// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/i18n/translatingContext.ts

/**
 * @file translatingContext.ts
 * @input InternationalizationContext、getResolve、defaultTranslator
 * @output 同一个上下文 key（供会翻译的模块使用）
 * @position 内部模块。翻译器从这里取上下文；加载本模块会填上「无 Provider」
 *   上下文里 defaultTranslator 的英文翻译器。
 *
 * 与官方一致：导出的是自己的绑定（不是 re-export），保证打包器在模块被使用时
 * 保留这个模块及其副作用。
 */

import {InternationalizationContextKey} from './InternationalizationContext';
import {defaultTranslator} from './defaultTranslator';
import {getResolve} from './resolve';

defaultTranslator.translate ??= getResolve('en', {});

export const InternationalizationContext: typeof InternationalizationContextKey =
  InternationalizationContextKey;
