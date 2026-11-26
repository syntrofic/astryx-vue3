// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed, h, ref, shallowRef, type ComputedRef, type VNode, type VNodeChild} from 'vue';
import Dialog from './Dialog.vue';
import type {DialogProps} from './Dialog.types';

type DialogOptions = Omit<DialogProps, 'isOpen' | 'onOpenChange' | 'children'>;

export interface ImperativeDialogReturn {
  show: (content: VNodeChild, options?: DialogOptions) => void;
  hide: () => void;
  isOpen: ComputedRef<boolean>;
  element: ComputedRef<VNode>;
}

export function useImperativeDialog(defaultOptions?: DialogOptions): ImperativeDialogReturn {
  const open = ref(false);
  const content = shallowRef<VNodeChild>(null);
  const options = shallowRef(defaultOptions);

  function show(nextContent: VNodeChild, nextOptions?: DialogOptions): void {
    content.value = nextContent;
    if (nextOptions) options.value = {...options.value, ...nextOptions};
    open.value = true;
  }

  function hide(): void {
    open.value = false;
  }

  const element = computed(() => {
    const body = content.value;
    // 官方顺序：isOpen/onOpenChange 在前，defaultOptions/options 展开在后
    // （JSX 后写的属性覆盖先写的；类型上 DialogOptions 已 Omit 这两个键）。
    return h(Dialog, {
      isOpen: open.value,
      onOpenChange: (value: boolean) => {
        if (!value) hide();
      },
      ...defaultOptions,
      ...options.value,
    }, {default: () => body});
  });

  return {show, hide, isOpen: computed(() => open.value), element};
}
