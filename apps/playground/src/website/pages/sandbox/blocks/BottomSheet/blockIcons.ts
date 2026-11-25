// Heroicons v2.2.0, MIT license.
import {defineComponent, h} from 'vue';

export const ArrowLeftIcon = defineComponent({
  name: 'ArrowLeftIcon',
  setup: () => () => h('svg', {"width":"1em","height":"1em","fill":"none","viewBox":"0 0 24 24","stroke-width":"1.5","stroke":"currentColor","aria-hidden":"true"}, [
    h('path', {"stroke-linecap":"round","stroke-linejoin":"round","d":"M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18"}),
  ]),
});

export const ArrowRightIcon = defineComponent({
  name: 'ArrowRightIcon',
  setup: () => () => h('svg', {"width":"1em","height":"1em","fill":"none","viewBox":"0 0 24 24","stroke-width":"1.5","stroke":"currentColor","aria-hidden":"true"}, [
    h('path', {"stroke-linecap":"round","stroke-linejoin":"round","d":"M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3"}),
  ]),
});

export const FlagIcon = defineComponent({
  name: 'FlagIcon',
  setup: () => () => h('svg', {"width":"1em","height":"1em","fill":"none","viewBox":"0 0 24 24","stroke-width":"1.5","stroke":"currentColor","aria-hidden":"true"}, [
    h('path', {"stroke-linecap":"round","stroke-linejoin":"round","d":"M3 3v1.5M3 21v-6m0 0 2.77-.693a9 9 0 0 1 6.208.682l.108.054a9 9 0 0 0 6.086.71l3.114-.732a48.524 48.524 0 0 1-.005-10.499l-3.11.732a9 9 0 0 1-6.085-.711l-.108-.054a9 9 0 0 0-6.208-.682L3 4.5M3 15V4.5"}),
  ]),
});

