// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, inject, onUnmounted, provide, watch, type PropType} from 'vue';
import {
  forgetPresented,
  handOffUnexposed,
  isExposed,
  notePresented,
  releaseAllHeld,
} from './modalAnnounce';
import {ModalAnnounceContext, type ModalAnnounceScope} from './useAnnounce';
import {observeMutations} from './sharedMutationObserver';

export const ModalAnnounceProvider = defineComponent({
  name: 'AstryxModalAnnounceProvider',
  props: {
    dialog: {type: Object as PropType<HTMLDialogElement | null>, default: null},
    isOpen: Boolean,
  },
  setup(props, {slots}) {
    const scope: ModalAnnounceScope = {
      dialogRef: {get current() { return props.dialog; }},
      get isOpen() { return props.isOpen; },
      parent: inject(ModalAnnounceContext, null),
    };
    provide(ModalAnnounceContext, scope);

    let session: {dialog: HTMLDialogElement; stop: () => void} | null = null;
    function stopSession(): void {
      const previous = session;
      if (!previous) return;
      session = null;
      previous.stop();
      handOffUnexposed(previous.dialog);
      forgetPresented(previous.dialog);
      releaseAllHeld();
    }

    watch(
      () => [props.dialog, props.isOpen] as const,
      ([dialog, isOpen]) => {
        if (session && session.dialog !== dialog) stopSession();
        if (!dialog || session || (!isOpen && !dialog.open)) return;

        notePresented(dialog);
        let wasOpen = dialog.open;
        const stop = observeMutations(
          dialog,
          {attributes: true, attributeFilter: ['open', 'inert', 'aria-hidden']},
          () => {
            if (dialog.open !== wasOpen) {
              wasOpen = dialog.open;
              notePresented(dialog);
            }
            if (!isExposed(dialog)) handOffUnexposed(dialog);
            if (!dialog.open || isExposed(dialog)) releaseAllHeld();
            if (!dialog.open) {
              stop();
              forgetPresented(dialog);
              session = null;
            }
          },
        );
        session = {dialog, stop};
      },
      {flush: 'post', immediate: true},
    );
    onUnmounted(stopSession);
    return () => slots.default?.();
  },
});
