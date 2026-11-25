// Copyright (c) Meta Platforms, Inc. and affiliates.
import {onBeforeUnmount, toValue, watch, type MaybeRefOrGetter} from 'vue';
import {
  announceInModal,
  enclosingModalDialog,
  useAnnounceWithReceipt,
  type WithdrawAnnouncement,
} from './useAnnounce';

/** Announce each busy start once and return a way to withdraw it before an outcome. */
export function useBusyAnnouncement(
  isBusy: () => boolean,
  message: () => string,
  elementRef?: MaybeRefOrGetter<Element | null | undefined>,
): () => void {
  const announce = useAnnounceWithReceipt();
  let hasAnnounced = false;
  let cancelFrame: (() => void) | undefined;
  let withdraw: WithdrawAnnouncement | null = null;

  watch(isBusy, busy => {
    if (!busy) {
      hasAnnounced = false;
      cancelFrame?.();
      cancelFrame = undefined;
      withdraw = null;
      return;
    }
    if (hasAnnounced) return;

    const report = () => {
      cancelFrame = undefined;
      hasAnnounced = true;
      // Resolve after a same-update modal has had time to call showModal().
      const dialog = enclosingModalDialog(toValue(elementRef));
      withdraw = dialog == null ? announce(message()) : announceInModal(dialog, message());
    };
    const view = toValue(elementRef)?.ownerDocument.defaultView ??
      (typeof window === 'undefined' ? null : window);
    if (!view) return;
    if (typeof view.requestAnimationFrame === 'function') {
      const frame = view.requestAnimationFrame(report);
      cancelFrame = () => view.cancelAnimationFrame(frame);
    } else {
      const timer = setTimeout(report, 16);
      cancelFrame = () => clearTimeout(timer);
    }
  }, {immediate: true, flush: 'post'});

  function settle(): void {
    if (cancelFrame) {
      cancelFrame();
      cancelFrame = undefined;
      hasAnnounced = true;
    }
    withdraw?.();
    withdraw = null;
  }
  onBeforeUnmount(settle);
  return settle;
}
