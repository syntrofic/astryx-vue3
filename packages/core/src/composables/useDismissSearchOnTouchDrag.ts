// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/internal/useDismissSearchOnTouchDrag.ts（117 行）

/**
 * @file useDismissSearchOnTouchDrag.ts
 * @input 调用方的搜索输入元素、焦点目标，以及结果列表上的触摸事件
 * @output 结果列表的触摸处理器：单指竖直拖拽把焦点从聚焦中的搜索框移走，
 *   于是屏幕键盘收起、行露出，查询文本保留；焦点交给调用方目标（sheet 的
 *   panel），绝不落到打开模态后面的页面 body。
 * @position core 内部共享（官方 `src/internal/`）：Tokenizer 与 PowerSearch 的
 *   触摸 sheet 共用。Vue 版放在 composables（新增文件），不进入 barrel。
 *
 * 语义（逐条对齐官方）：
 * - 只认单指；多指手势立即放弃。
 * - 移动超过 8px 才算拖拽；小位移、点按不动焦点。
 * - 不监听 scroll（过滤会把 scrollTop 夹回并触发 scroll，而输入者只是在打字）。
 */

const DRAG_THRESHOLD_PX = 8;

type SearchInput = HTMLElement | null | undefined;

export interface DismissSearchOnTouchDragHandlers {
  onTouchstart: (event: TouchEvent) => void;
  onTouchmove: (event: TouchEvent) => void;
  onTouchend: (event: TouchEvent) => void;
  onTouchcancel: (event: TouchEvent) => void;
}

/**
 * @param getSearchInputs 返回调用方持有的搜索输入（通常一两个 <input>）。
 * @param getFocusTarget 拖拽开始后焦点要去的元素；缺省时直接 blur 搜索框。
 */
export function useDismissSearchOnTouchDrag(
  getSearchInputs: () => ReadonlyArray<SearchInput>,
  getFocusTarget?: () => HTMLElement | null | undefined,
): DismissSearchOnTouchDragHandlers {
  let startY: number | null = null;
  const reset = (): void => {
    startY = null;
  };

  return {
    onTouchstart: (event: TouchEvent) => {
      startY = event.touches.length === 1 ? (event.touches[0]?.clientY ?? null) : null;
    },
    onTouchmove: (event: TouchEvent) => {
      if (event.touches.length !== 1) {
        reset();
        return;
      }
      const start = startY;
      const currentY = event.touches[0]?.clientY ?? null;
      if (
        start == null ||
        currentY == null ||
        Math.abs(currentY - start) < DRAG_THRESHOLD_PX
      ) {
        return;
      }
      reset();
      const focusedSearch = getSearchInputs().find(
        input => input != null && input === document.activeElement,
      );
      if (focusedSearch == null) {
        return;
      }
      const target = getFocusTarget?.();
      if (target != null) {
        target.focus({preventScroll: true});
      } else {
        focusedSearch.blur();
      }
    },
    onTouchend: reset,
    onTouchcancel: reset,
  };
}
