// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/useBusyAnnouncement.ts（最小等价实现）

/**
 * @file useBusyAnnouncement.ts
 * @input 控件是否忙碌、要播报的文案、播报函数
 * @output settle 函数——拥有者播报结果前调用它，丢弃尚未播报的忙碌开始
 * @position 组件内 a11y 工具：忙碌 Spinner 是装饰性的，控件自己播报忙碌状态，
 *   每次忙碌开始只播报一次（re-render 不重复），settle 后重新武装。
 *
 * 语义差异（Vue ↔ React / 未移植部分，见 docs/parity/CommandPaletteInput.md）：
 * - 官方在原生模态内改走该 `<dialog>` 自己的 live region（AST-086 FR14）；
 *   Vue 版暂统一走页面级共享 polite 通道（composables/useAnnounce 的既有
 *   TEMP-PENDING）；
 * - 官方用 `takeJoinedAnnouncement` / `withdrawPendingAnnouncement` 精确撤回
 *   已写入但尚未暴露的消息；Vue 版用「取消下一帧 + 标记已播报」达到同样的
 *   「忙碌开始不会跟在它的结果之后」语义（结果播报本身总在 settle 之后）。
 */

import {onBeforeUnmount, watch} from 'vue';
import type {AnnounceFn} from '../../composables';

export function useBusyAnnouncement(
  isBusy: () => boolean,
  message: () => string,
  announce: AnnounceFn,
): () => void {
  let hasAnnounced = false;
  let frame: number | null = null;

  const cancelFrame = (): void => {
    if (frame == null) return;
    if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
    frame = null;
  };

  watch(
    isBusy,
    busy => {
      if (!busy) {
        hasAnnounced = false;
        cancelFrame();
        return;
      }
      if (hasAnnounced) return;
      if (typeof requestAnimationFrame !== 'function') {
        hasAnnounced = true;
        announce(message());
        return;
      }
      frame = requestAnimationFrame(() => {
        frame = null;
        hasAnnounced = true;
        announce(message());
      });
    },
    {flush: 'post'},
  );

  onBeforeUnmount(cancelFrame);

  return () => {
    cancelFrame();
    // 仍在忙碌、只是尚未提交 settled 状态：不要再排一次播报。
    hasAnnounced = true;
  };
}
