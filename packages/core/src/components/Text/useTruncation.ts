// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Text/useTruncation.ts

/**
 * @file useTruncation.ts
 * @output useTruncation composable —— 检测文本是否被截断（官方公开导出）
 * @position Hook；Text.tsx / Heading.tsx 使用（官方亦被 Lightbox 使用）。
 *
 * 尺寸与文本变化复用共享 ResizeObserver 和 MutationObserver。
 */

import {onBeforeUnmount, readonly, ref, watch, type Ref} from 'vue';
import {observeResizeAfterLayout} from '../../utils/sharedResizeObserver';
import {observeContent} from '../../composables/sharedMutationObserver';

export interface UseTruncationOptions {
  /**
   * Maximum number of lines before truncation.
   * 0 = no truncation, hook returns isTruncated: false
   */
  maxLines: number;

  /**
   * Pass true while the text is shown in full; the hook keeps reporting
   * whether it is cut off when clamped.
   */
  isExpanded?: boolean;
}

export interface UseTruncationReturn {
  /**
   * Ref callback to attach to the text element
   */
  ref: (element: HTMLElement | null) => void;

  /**
   * Whether the text is currently truncated (overflowing)
   */
  isTruncated: Readonly<Ref<boolean>>;

  /**
   * Full text content for tooltip display
   */
  fullText: Readonly<Ref<string>>;
}

/** 组件内部使用的版本：maxLines / isExpanded 以 getter 传入，随 props 变化重测。 */
export interface UseTruncationInternalReturn extends UseTruncationReturn {
  /** 立即重新测量当前元素（props 变化时由组件调用）。 */
  remeasure: () => void;
}

/**
 * Hook for detecting text overflow/truncation.
 *
 * - Single-line: compares scrollWidth > offsetWidth
 * - Multi-line: uses Range.getBoundingClientRect() to measure actual content
 *   height, bypassing -webkit-line-clamp's clamped scrollHeight
 */
export function useTruncationInternal(
  getMaxLines: () => number,
  getIsExpanded: () => boolean = () => false,
): UseTruncationInternalReturn {
  const isTruncated = ref(false);
  const fullText = ref('');

  // The values last set as state. A measurement that finds the same values sets
  // nothing, so a list that mounts many texts dispatches no updates.
  const shown = {isTruncated: false, fullText: ''};
  const setIsTruncated = (value: boolean): void => {
    if (shown.isTruncated !== value) {
      shown.isTruncated = value;
      isTruncated.value = value;
    }
  };
  const setFullText = (value: string): void => {
    if (shown.fullText !== value) {
      shown.fullText = value;
      fullText.value = value;
    }
  };

  let elementRef: HTMLElement | null = null;
  let unobserveRef: (() => void) | null = null;
  let unobserveContentRef: (() => void) | null = null;

  // The last measured answer, which the text keeps while it is expanded.
  const answer = {isTruncated: false, fullText: ''};
  // The text an expanded element kept its answer for when it went.
  let keptFor: HTMLElement | null = null;
  let unmounted = false;

  function checkTruncation(element: HTMLElement): void {
    const maxLines = getMaxLines();
    if (maxLines === 0) {
      setIsTruncated(false);
      return;
    }

    // Capture full text content
    answer.fullText = element.textContent ?? '';
    setFullText(answer.fullText);

    // Check for overflow
    if (maxLines === 1) {
      // Single-line: check horizontal overflow
      answer.isTruncated = element.scrollWidth > element.offsetWidth;
      setIsTruncated(answer.isTruncated);
    } else {
      // Multi-line: use Range to measure actual content height.
      // When -webkit-line-clamp is active, browsers may report
      // scrollHeight === offsetHeight (the clamped size), so the naive check
      // fails. Range.getBoundingClientRect() measures the real content.
      let contentHeight = element.scrollHeight;
      try {
        const range = element.ownerDocument.createRange();
        range.selectNodeContents(element);
        contentHeight = range.getBoundingClientRect().height;
        range.detach();
      } catch {
        // Fallback to scrollHeight (e.g. jsdom in tests)
      }
      answer.isTruncated = contentHeight > element.offsetHeight;
      setIsTruncated(answer.isTruncated);
    }
  }

  function detachObservers(): void {
    unobserveRef?.();
    unobserveRef = null;
    unobserveContentRef?.();
    unobserveContentRef = null;
  }

  /**
   * Ref callback（官方 useTruncation 的 ref）：挂载 / 卸载 / 换元素时管理观察。
   * 用回调而非元素退订，避免影响同一节点的其它观察者。
   */
  function setElement(element: HTMLElement | null): void {
    detachObservers();

    const previous = elementRef;
    elementRef = element;
    if (unmounted) {
      return;
    }

    // Shown in full, the text keeps the answer it had when clamped.
    if (getIsExpanded()) {
      if (element != null) {
        setIsTruncated(answer.isTruncated);
        setFullText(answer.fullText);
      } else {
        keptFor = previous;
      }
      return;
    }

    // A kept answer is about the text it measured. Other text starts from none.
    const kept = keptFor;
    keptFor = null;
    if (kept != null && element !== kept) {
      answer.isTruncated = false;
      answer.fullText = '';
      setIsTruncated(false);
      setFullText('');
    }

    if (element && getMaxLines() > 0) {
      const unobserve = observeResizeAfterLayout(element, () => checkTruncation(element));
      if (unobserve == null) {
        checkTruncation(element);
      }
      unobserveRef = unobserve;
      // New text in a box that keeps its size fires no resize, so the captured
      // text and truncated state would otherwise stay stale.
      unobserveContentRef = observeContent(element, () =>
        checkTruncation(element),
      );
    } else {
      setIsTruncated(false);
      setFullText('');
    }
  }

  // Props 变化（maxLines / isExpanded）→ 重新挂观察并测量。
  watch(
    [getMaxLines, getIsExpanded],
    () => {
      if (elementRef != null) {
        setElement(elementRef);
      }
    },
    {flush: 'post'},
  );

  onBeforeUnmount(() => {
    unmounted = true;
    detachObservers();
    elementRef = null;
  });

  return {
    ref: setElement,
    isTruncated: readonly(isTruncated) as Readonly<Ref<boolean>>,
    fullText: readonly(fullText) as Readonly<Ref<string>>,
    remeasure: () => {
      if (elementRef != null) {
        checkTruncation(elementRef);
      }
    },
  };
}

/**
 * Public composable（与官方签名同名同义）。
 *
 * @example
 * ```ts
 * const truncation = useTruncation({maxLines: 2});
 * ```
 * 模板里 `<div :ref="truncation.ref" :style="{'--astryx-text-line-clamp': 2}">`。
 */
export function useTruncation(
  options: UseTruncationOptions,
): UseTruncationReturn {
  const {isTruncated, fullText, ref: setRef} = useTruncationInternal(
    () => options.maxLines,
    () => options.isExpanded ?? false,
  );
  return {ref: setRef, isTruncated, fullText};
}
