// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/PowerSearch/resolveOperatorLabel.ts（40 行）

/**
 * @file resolveOperatorLabel.ts
 * @input PowerSearchOperator + translator（共享 i18n 的 `TranslatorFn`）
 * @output Display string for the operator label
 * @position Shared label-resolution helper used at every render site that
 *   reads an operator's display text（PowerSearch / PowerSearchToken /
 *   PowerSearchBottomSheet / PowerSearchEditPopover / powerSearchSource）。
 *
 * i18n 接线（共享层，2026-11-25）：不再有组件内英文 shim。调用方传
 * `usePowerSearchStrings().t`（跟随 Provider locale）。自定义 operator 可命名
 * 任意 Astryx key，故与官方一致：本模块注册**整份**英文 catalog
 * （`registerFullEnglishFallback`），未传 translator 时用 shipped 英文解析
 * （无 Provider 语义），与官方 `resolveOperatorLabel(operator, t)` 的发布行为一致。
 */

import type {TranslatorFn} from '../../i18n';
import {defaultTranslator, registerFullEnglishFallback} from '../../i18n';
import type {PowerSearchOperator} from './PowerSearch.types';

// 官方 `resolveOperatorLabel.ts` 同款：custom operator 的 i18nKey 可能是任意
// Astryx key，因此注册整份英文而不是只注册 PowerSearch 用到的 key。
registerFullEnglishFallback();

/** 无 Provider / 未传 translator 时的 shipped 英文 translator（官方发布语义）。 */
const shippedEnglishTranslator: TranslatorFn = (key, values) =>
  defaultTranslator.translate?.(key, values) ?? key;

/** 官方 `resolveOperatorLabel`（i18nKey 变体查共享 i18n 的英文/catalog）。 */
export function resolveOperatorLabel(
  operator: PowerSearchOperator,
  translator: TranslatorFn = shippedEnglishTranslator,
): string {
  if ('label' in operator && operator.label !== undefined) {
    return operator.label;
  }
  return translator(operator.i18nKey);
}
