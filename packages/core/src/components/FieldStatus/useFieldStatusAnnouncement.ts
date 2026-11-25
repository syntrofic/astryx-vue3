// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/FieldStatus/useFieldStatusAnnouncement.ts

/**
 * @file useFieldStatusAnnouncement.ts
 * @input 状态消息与状态类型（均为 MaybeRefOrGetter，便于响应式）
 * @output useFieldStatusAnnouncement —— 通过常驻 live region 播报字段状态
 * @position Field 家族内部：FieldStatus（attached / detached 消息框）与 Field
 *   （`statusVariant="tooltip"`，不渲染消息框）共用同一个播报时机。
 *
 * 官方语义（逐条保留）：
 * - 错误用 assertive，warning / success 用 polite；
 * - 消息首次出现（含挂载时）播报一次，消息或类型变化时再次播报；
 * - 空/缺失消息不播报。
 */

import {onMounted, toValue, watch, type MaybeRefOrGetter} from 'vue';
import {useAnnounce} from '../../composables';
import type {InputStatusType} from '../Field/types';

/**
 * 通过常驻 live region 播报字段状态消息。
 *
 * @param message - 状态消息；空/undefined 不播报
 * @param type - 状态类型；`'error'` assertive，其余 polite
 */
export function useFieldStatusAnnouncement(
  message: MaybeRefOrGetter<string | undefined>,
  type: MaybeRefOrGetter<InputStatusType | undefined>,
): void {
  const announce = useAnnounce();

  const speak = (): void => {
    const text = toValue(message);
    if (!text) return;
    announce(text, toValue(type) === 'error' ? 'assertive' : 'polite');
  };

  // 官方 `useEffect(..., [announce, message, type])`：挂载即判定一次，
  // 之后消息/类型变化重新播报（watch 不含 immediate，避免挂载时双播）。
  onMounted(speak);
  watch([() => toValue(message), () => toValue(type)], speak, {
    flush: 'post',
  });
}
