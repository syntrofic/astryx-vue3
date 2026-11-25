// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, provide, type PropType} from 'vue';
import {DropdownMenuDescendantTabKey, DropdownMenuSurfaceKey, provideDropdownMenuContext, provideDropdownMenuRootOpen, type DropdownMenuContextValue, type DropdownMenuSurfaceValue} from './menuContext';

export default defineComponent({
  name: 'AstryxMenuSurfaceProvider',
  props: {
    context: {type: Object as PropType<DropdownMenuContextValue>, required: true},
    surface: {type: Object as PropType<DropdownMenuSurfaceValue | null>, default: null},
    rootOpen: {type: Function as PropType<() => boolean>, required: true},
    descendantTab: Function as PropType<(event: KeyboardEvent) => void>,
  },
  setup(props, {slots}) {
    provideDropdownMenuContext(props.context);
    provide(DropdownMenuSurfaceKey, props.surface);
    provideDropdownMenuRootOpen(() => props.rootOpen());
    provide(DropdownMenuDescendantTabKey, props.descendantTab ? (event: KeyboardEvent) => props.descendantTab?.(event) : null);
    return () => slots.default?.();
  },
});
