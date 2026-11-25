// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/useAdaptivePresentation.ts（73 行）

/**
 * @file useAdaptivePresentation.ts
 * @input 组件的 `presentation` prop（'popover' | 'bottom-sheet' | 'adaptive'）
 * @output resolved presentation：'popover' | 'bottom-sheet'
 * @position 内部 overlay 策略，跨组件族共享（PowerSearch / Tokenizer /
 *   Selector / MultiSelector 等）。官方另有 `usePresentation`
 *   (utils/presentation.ts，同时决定 touchModes)，本文件只移植
 *   useAdaptivePresentation 这一面。
 *
 * 官方语义（逐条保留）：
 * - 固定的 presentation 直接返回自身，**从不**读取媒体查询、不持有监听器；
 * - `adaptive` 按「紧凑视口 + 粗主指针」解析：平板/大屏触摸设备保持 popover，
 *   手机（横竖屏都算，按主题 `md` 断点与 500px 高度）得到 bottom-sheet；
 * - SSR 快照为「非紧凑」（official `notCompact`），服务端与水合首帧 adaptive
 *   一律是 popover；固定 `'bottom-sheet'` 在服务端也解析为 bottom-sheet。
 *
 * Vue 语义差异（ADR-6）：
 * - 官方用 `useSyncExternalStore`；Vue 用 `shallowRef` + `watchMediaQuery` 订阅
 *   （`onMounted` 后才建立监听，SSR 安全）。
 * - `useCompactDefinition()` 读取当前主题的紧凑定义，缺省使用官方宽高阈值。
 */

import {
  computed,
  getCurrentScope,
  onMounted,
  onScopeDispose,
  shallowRef,
  toValue,
  watch,
  type ComputedRef,
  type MaybeRefOrGetter,
} from 'vue';
import {DEFAULT_COMPACT_DEFINITION} from '../theme/themeAdaptations';
import {useCompactDefinition} from '../theme/useTheme';
import {watchMediaQuery} from './mediaQuery';

/** 官方 `AdaptivePresentation`。 */
export type AdaptivePresentation = 'popover' | 'bottom-sheet' | 'adaptive';

/** 官方 `ResolvedAdaptivePresentation`。 */
export type ResolvedAdaptivePresentation = Exclude<
  AdaptivePresentation,
  'adaptive'
>;

/**
 * 紧凑 + 粗指针的媒体查询（官方 `COMPACT_TOUCH_PRESENTATION_QUERY`，
 * 默认宽度点下的值）：宽度低于主题 `md`（默认 768）或高度低于 500，
 * 且主指针为 coarse。
 */
export const COMPACT_TOUCH_PRESENTATION_QUERY =
  DEFAULT_COMPACT_DEFINITION.coarsePointerQuery;

/** 服务端 / 无 matchMedia 环境下的快照：官方 `notCompact`。 */
const NOT_COMPACT = false;

function readCompactTouch(query: string): boolean {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return NOT_COMPACT;
  }
  return window.matchMedia(query).matches;
}

/**
 * 把 `presentation` 解析为实际呈现面。
 *
 * @param presentation - 组件的 `presentation` prop；接受 ref/getter 以跟随
 *   prop 变化（Vue 惯例）。
 *
 * @example
 * ```ts
 * const resolved = useAdaptivePresentation(() => props.presentation);
 * // resolved.value === 'bottom-sheet' | 'popover'
 * ```
 */
export function useAdaptivePresentation(
  presentation: MaybeRefOrGetter<AdaptivePresentation>,
): ComputedRef<ResolvedAdaptivePresentation> {
  const wantsAdaptive = computed(() => toValue(presentation) === 'adaptive');
  const compact = useCompactDefinition(wantsAdaptive);
  const query = computed(() => wantsAdaptive.value ? compact.value.coarsePointerQuery : undefined);
  const isCompactTouch = shallowRef(NOT_COMPACT);
  let stop: (() => void) | null = null;

  const unsubscribe = (): void => {
    stop?.();
    stop = null;
  };

  const subscribe = (): void => {
    unsubscribe();
    // 固定呈现从不读取该 query（官方 INV5）。
    const activeQuery = query.value;
    if (!activeQuery) {
      isCompactTouch.value = NOT_COMPACT;
      return;
    }
    isCompactTouch.value = readCompactTouch(activeQuery);
    stop = watchMediaQuery(
      typeof window === 'undefined' ? undefined : window,
      activeQuery,
      matches => {
        isCompactTouch.value = matches;
      },
    );
  };

  onMounted(subscribe);
  watch(query, subscribe, {flush: 'post'});
  if (getCurrentScope() != null) {
    onScopeDispose(unsubscribe);
  }

  return computed<ResolvedAdaptivePresentation>(() => {
    const request = toValue(presentation);
    if (request !== 'adaptive') {
      return request;
    }
    return isCompactTouch.value ? 'bottom-sheet' : 'popover';
  });
}
