// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed, h, ref, shallowRef, type ComputedRef, type VNode} from 'vue';
import type {BaseProps} from '../../BaseProps';
import {useElementRef, type VueRef} from '../../composables/useMergedRefs';
import AlertDialog from './AlertDialog.vue';
import type {AlertDialogProps} from './AlertDialog.types';

type AlertDialogOptions = Omit<AlertDialogProps, 'isOpen' | 'onOpenChange'> &
  Omit<BaseProps<HTMLDialogElement>, keyof AlertDialogProps> & {
    ref?: VueRef<HTMLDialogElement>;
  };

export interface ImperativeAlertDialogReturn {
  show: (options: AlertDialogOptions) => void;
  hide: () => void;
  isOpen: ComputedRef<boolean>;
  element: ComputedRef<VNode | null>;
}

export function useImperativeAlertDialog(): ImperativeAlertDialogReturn {
  const open = ref(false);
  const options = shallowRef<AlertDialogOptions | null>(null);
  const dialog = shallowRef<InstanceType<typeof AlertDialog> | null>(null);
  useElementRef(() => dialog.value?.el, () => options.value?.ref);

  function show(nextOptions: AlertDialogOptions): void {
    options.value = nextOptions;
    open.value = true;
  }

  function hide(): void {
    open.value = false;
  }

  const element = computed(() => {
    if (!options.value) return null;
    const {ref: _ref, ...props} = options.value;
    return h(AlertDialog, {
      ...props,
      ref: dialog,
      isOpen: open.value,
      onOpenChange: (value: boolean) => {
        if (!value) hide();
      },
    });
  });

  return {show, hide, isOpen: computed(() => open.value), element};
}
