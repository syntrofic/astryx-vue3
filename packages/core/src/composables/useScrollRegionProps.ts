// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/useScrollRegionProps.ts（76 行）。
//
// 'use client' 语义：模块顶层不访问 window / document；观察只在元素经模板 ref
// 写入后（watcher flush: 'post'）发生，SSR 首帧 `overflows` 恒为 false——与官方
// `useState(false)` 的初始渲染逐字符一致。

/**
 * @file useScrollRegionProps.ts
 * @input 区域是否可滚动，以及调用方自己的 role 与无障碍名称
 * @output useScrollRegionProps：区域的元素 ref、role 与无障碍名称——内容溢出时
 *   区域才是命名的 group
 * @position LayoutContent、LayoutPanel 与 StackItem 共用的内部 composable。
 *
 * 与官方一致（`AppShell/observeMainOverflow` + i18n 译文）：
 * - 只在「可滚动 + 无 caller role + 内容实际溢出」时，区域才是 `role="group"`；
 *   名称取 caller 的 `label`，缺省时取译文 `@astryx.scrollRegion.label`（英文 "Content"）。
 * - caller 的 `role` 总是胜出且**不**配默认名（单个 main landmark 只靠 role 本身），
 *   因此有 caller role 的区域不被观察；caller 的 `label` 也总是胜出、始终透传。
 * - 区域不滚动时，caller 自己的 role/label 原样透传。
 *
 * Vue 语义差异（与 useScrollableArea 同一约定，见 docs/parity/composables.md）：
 * - 返回 shallowRef `elementRef`（模板 `ref="..."` 写入）而不是 React 的 callback ref；
 *   官方 ref 回调随 `hasRole`/`isScrollable` 变化重挂观察，Vue 版用 watcher 在
 *   元素 / isScrollable / hasRole 变化时重挂，语义等价。
 * - `isScrollable` / `role` / `label` 接受 `MaybeRefOrGetter`（Vue 惯用法），
 *   响应 props/attrs 变化；SSR 首帧取初始值。
 * - 返回 `ariaLabel`（camelCase ComputedRef）对应官方的 `'aria-label'` 键；
 *   模板以 `:aria-label` 绑定。
 */

import {
  computed,
  shallowRef,
  toValue,
  watch,
  type ComputedRef,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue';
import {
  registerEnglishFallback,
  useComponentTranslator,
} from '../i18n/useComponentTranslator';
import english from '../i18n/generated-english/hooks/useScrollRegionProps.generated';
import {observeMainOverflow} from '../components/AppShell/observeMainOverflow';
import {isHTMLElement} from './nodeType';

registerEnglishFallback(english);

/** HTML ARIA role（官方 `React.AriaRole`；Vue 无对应导出，与组件类型同样收窄为 string）。 */
type AriaRole = string;

export interface ScrollRegionOptions {
  /**
   * Whether the region may scroll at all (`overflow: auto`).
   * 接受 MaybeRefOrGetter；值变化时按官方 ref 回调重挂的语义重新布线。
   */
  isScrollable: MaybeRefOrGetter<boolean>;
  /** The caller's role. It always wins, and takes no default name. */
  role?: MaybeRefOrGetter<AriaRole | undefined>;
  /** The caller's accessible name. It always wins. */
  label?: MaybeRefOrGetter<string | undefined>;
}

export interface ScrollRegionProps {
  /**
   * 区域根元素的模板 ref（对应官方返回的 callback `ref`）。
   * 模板 `ref="..."` 绑定后由 Vue 写入；组件可把它一并 expose 给调用方。
   */
  elementRef: Ref<HTMLElement | null>;
  /** 区域的 role：caller role 优先；可滚动且溢出且无 caller role 时为 `'group'`。 */
  role: ComputedRef<AriaRole | undefined>;
  /**
   * 区域的无障碍名称（官方返回对象的 `'aria-label'` 键）：caller label 优先；
   * 可滚动且溢出且无 caller label 时为译文 `@astryx.scrollRegion.label`。
   */
  ariaLabel: ComputedRef<string | undefined>;
}

/**
 * The region's ref, role and accessible name. While the region may scroll
 * and its content overflows, it is a group named by the caller's `label`, or
 * by the translated "Content". A caller's `role` is kept with only the
 * caller's `label`: a single main landmark relies on its role alone. When
 * the region does not scroll, the caller's own `role` and `label` pass
 * through unchanged.
 */
export function useScrollRegionProps(
  options: ScrollRegionOptions,
): ScrollRegionProps {
  const t = useComponentTranslator();
  const elementRef = shallowRef<HTMLElement | null>(null);
  const overflows = shallowRef(false);

  const readIsScrollable = () => toValue(options.isScrollable);
  const readRole = () => toValue(options.role);
  // A caller's role takes no default name, so its region is not observed.
  const hasRole = computed(() => readRole() != null);

  // 官方：ref 回调在元素到位且可滚动、无 caller role 时挂共享观察器，
  // 否则 `setOverflows(false)`；元素失效或条件变化时回调重跑（清理重来）。
  watch(
    [elementRef, readIsScrollable, hasRole],
    ([element, isScrollable, roleOwned], _previous, onCleanup) => {
      if (element == null || !isHTMLElement(element) || !isScrollable || roleOwned) {
        overflows.value = false;
        return;
      }
      const stop = observeMainOverflow(element, next => {
        overflows.value = next;
      });
      onCleanup(() => {
        stop();
        overflows.value = false;
      });
    },
    {immediate: true, flush: 'post'},
  );

  const isGroup = computed(
    () => !hasRole.value && readIsScrollable() && overflows.value,
  );

  return {
    elementRef,
    role: computed(
      () => readRole() ?? (isGroup.value ? 'group' : undefined),
    ),
    ariaLabel: computed(
      () =>
        toValue(options.label) ??
        (isGroup.value ? t('@astryx.scrollRegion.label') : undefined),
    ),
  };
}
