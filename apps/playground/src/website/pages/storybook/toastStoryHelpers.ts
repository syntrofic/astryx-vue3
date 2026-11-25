// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, onBeforeUnmount, type VNode, type VNodeChild} from 'vue';
import {Button, type ButtonProps} from '@syntrofic/core/Button';
import {Stack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import {ToastViewport, useToast, type ShowToastFn, type ToastDismissFn, type ToastViewportProps} from '@syntrofic/core/Toast';
import type {Fixture} from './storyCatalog';

export type RecordAction = (value: string) => void;

export function button(label: string, onClick?: () => void, variant?: ButtonProps['variant'], size?: ButtonProps['size']) {
  return h(Button, {label, variant, size, onClick});
}

export function stack(children: () => VNodeChild[], gap: 0 | 2 | 3 | 4 = 2, horizontal = false, wrap = false) {
  return h(Stack, {direction: horizontal ? 'horizontal' : 'vertical', gap, wrap: wrap ? 'wrap' : undefined}, {default: children});
}

export function supporting(label: string) {
  return h(Text, {type: 'supporting', color: 'secondary'}, {default: () => label});
}

export function viewport(children: () => VNodeChild, props: ToastViewportProps = {}) {
  return h(ToastViewport, props, {default: children});
}

export function useManagedToast() {
  const show = useToast();
  const dismissers = new Set<ToastDismissFn>();
  function reset() {
    for (const dismiss of dismissers) dismiss();
    dismissers.clear();
  }
  onBeforeUnmount(reset);
  const toast: ShowToastFn = options => {
    const dismiss = show(options);
    dismissers.add(dismiss);
    return () => { dismissers.delete(dismiss); dismiss(); };
  };
  return {toast, reset};
}

export function story(name: string, setup: (record: RecordAction) => () => VNode, title?: string, play?: Fixture['play']): Fixture {
  return {
    name, title, play,
    view: defineComponent({
      name,
      emits: ['action'],
      setup(_props, {emit}) { return setup(action => emit('action', action)); },
    }),
  };
}
