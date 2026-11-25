import {defineComponent, type Component, type RenderFunction, type Slots} from 'vue';

/** Use Vue setup for Storybook fixtures whose arguments arrive as canvas attrs. */
export function view<T>(setup: (attrs: T, slots: Slots) => RenderFunction): Component {
  return defineComponent({
    inheritAttrs: false,
    setup: (_, {attrs, slots}) => setup(attrs as T, slots),
  });
}
