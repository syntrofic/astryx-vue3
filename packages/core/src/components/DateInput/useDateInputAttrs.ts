// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed, useAttrs} from 'vue';
import {useFieldInputStyling} from '../Field';
import type {DateInputProps} from './DateInput.types';

export function useDateInputAttrs(props: DateInputProps) {
  const attrs = useAttrs();
  const {hasFieldBox, container} = useFieldInputStyling('DateInput', attrs, {
    get containerXstyle() { return props.containerXstyle; },
    get containerClassName() { return props.containerClassName; },
    get containerStyle() { return props.containerStyle; },
  });
  const rest = computed(() => {
    const {class: _class, className: _className, style: _style, xstyle: _xstyle, ...control} = attrs;
    return control;
  });
  return {rest, hasFieldBox, container};
}
