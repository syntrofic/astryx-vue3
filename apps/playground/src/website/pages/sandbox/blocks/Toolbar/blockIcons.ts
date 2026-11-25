// Heroicons v2.2.0, MIT license.
import {defineComponent, h} from 'vue';

export const ArchiveIcon = defineComponent({
  name: 'ArchiveIcon',
  setup: () => () => h('svg', {"width":"1em","height":"1em","fill":"none","viewBox":"0 0 24 24","stroke-width":"1.5","stroke":"currentColor","aria-hidden":"true"}, [
    h('path', {"stroke-linecap":"round","stroke-linejoin":"round","d":"m20.25 7.5-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z"}),
  ]),
});

export const FunnelIcon = defineComponent({
  name: 'FunnelIcon',
  setup: () => () => h('svg', {"width":"1em","height":"1em","fill":"none","viewBox":"0 0 24 24","stroke-width":"1.5","stroke":"currentColor","aria-hidden":"true"}, [
    h('path', {"stroke-linecap":"round","stroke-linejoin":"round","d":"M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 0 1-.659 1.591l-5.432 5.432a2.25 2.25 0 0 0-.659 1.591v2.927a2.25 2.25 0 0 1-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 0 0-.659-1.591L3.659 7.409A2.25 2.25 0 0 1 3 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0 1 12 3Z"}),
  ]),
});

export const AddIcon = defineComponent({
  name: 'AddIcon',
  setup: () => () => h('svg', {"width":"1em","height":"1em","fill":"none","viewBox":"0 0 24 24","stroke-width":"1.5","stroke":"currentColor","aria-hidden":"true"}, [
    h('path', {"stroke-linecap":"round","stroke-linejoin":"round","d":"M12 4.5v15m7.5-7.5h-15"}),
  ]),
});

export const ArrowLeftIcon = defineComponent({
  name: 'ArrowLeftIcon',
  setup: () => () => h('svg', {"width":"1em","height":"1em","fill":"none","viewBox":"0 0 24 24","stroke-width":"1.5","stroke":"currentColor","aria-hidden":"true"}, [
    h('path', {"stroke-linecap":"round","stroke-linejoin":"round","d":"M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18"}),
  ]),
});

// Lucide v1.67.0, ISC license.
export const SearchIcon = defineComponent({
  name: 'SearchIcon',
  setup: () => () => h('svg', {
    viewBox: '0 0 24 24',
    width: '1em',
    height: '1em',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': 2,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
  }, [
    h('path', { d: "m21 21-4.34-4.34" }),
    h('circle', { cx: "11", cy: "11", r: "8" }),
  ]),
});

// Lucide v1.67.0, ISC license.
export const ColumnSettingsIcon = defineComponent({
  name: 'ColumnSettingsIcon',
  setup: () => () => h('svg', {
    viewBox: '0 0 24 24',
    width: '1em',
    height: '1em',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': 2,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
  }, [
    h('path', { d: "M10.6 21H5a2 2 0 01-2-2V5a2 2 0 012-2h14a2 2 0 012 2v5.6" }),
    h('path', { d: "m14.305 19.53.923-.382" }),
    h('path', { d: "M15 3v7.6" }),
    h('path', { d: "m15.229 16.852-.924-.383" }),
    h('path', { d: "m16.852 15.228-.383-.923" }),
    h('path', { d: "m16.852 20.772-.383.924" }),
    h('path', { d: "m19.148 15.228.383-.923" }),
    h('path', { d: "m19.53 21.696-.382-.924" }),
    h('path', { d: "m20.773 16.852.922-.383" }),
    h('path', { d: "m20.773 19.148.922.383" }),
    h('path', { d: "M9 3v18" }),
    h('circle', { cx: "18", cy: "18", r: "3" }),
  ]),
});
