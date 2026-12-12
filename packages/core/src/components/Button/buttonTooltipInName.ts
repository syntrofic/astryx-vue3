// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, provide, type InjectionKey} from 'vue';

export const buttonTooltipInName: InjectionKey<boolean> =
  Symbol.for('astryx.context.ButtonTooltipInNameContext.v1');

export const ButtonTooltipInName = defineComponent({
  setup(_, {slots}) {
    provide(buttonTooltipInName, true);
    return () => slots.default?.();
  },
});
