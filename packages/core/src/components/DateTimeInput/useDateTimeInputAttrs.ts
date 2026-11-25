// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed, useAttrs} from 'vue';
import {useFieldInputStyling} from '../Field';
import type {DateTimeInputProps} from './DateTimeInput.types';

export function useDateTimeInputAttrs(props: DateTimeInputProps) {
  const attrs = useAttrs();
  const {container} = useFieldInputStyling('DateTimeInput', attrs, {
    get containerXstyle() { return props.containerXstyle; },
    get containerClassName() { return props.containerClassName; },
    get containerStyle() { return props.containerStyle; },
  });
  const inputAttrs = computed(() => {
    const {
      id, 'aria-describedby': describedBy, 'aria-labelledby': labelledBy,
      onBlur, onClick, onFocus, onKeyDown, onKeydown,
      class: _class, style: _style, xstyle: _xstyle, className: _className,
      ref: _ref, ...rest
    } = attrs;
    return {
      id: id as string | undefined,
      describedBy: describedBy as string | undefined,
      labelledBy: labelledBy as string | undefined,
      onBlur: onBlur as ((event: FocusEvent) => void) | undefined,
      onClick: onClick as ((event: MouseEvent) => void) | undefined,
      onFocus: onFocus as ((event: FocusEvent) => void) | undefined,
      onKeyDown: (onKeydown ?? onKeyDown) as ((event: KeyboardEvent) => void) | undefined,
      rest,
    };
  });
  return {container, inputAttrs};
}
