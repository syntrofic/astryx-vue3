// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h} from 'vue';

function icon(name: string, path: string) {
  return defineComponent({name, setup() { return () => h('svg', {
    viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, 'aria-hidden': 'true',
  }, [h('path', {d: path, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'})]); }});
}
export const ChevronRightIcon = icon('ChevronRightIcon', 'm8.25 4.5 7.5 7.5-7.5 7.5');
export const InboxIcon = icon('InboxIcon', 'M2.25 13.5h4.75a2.25 2.25 0 0 1 1.92 1.08l.66 1.09a2.25 2.25 0 0 0 1.93 1.08h.98a2.25 2.25 0 0 0 1.93-1.08l.66-1.09A2.25 2.25 0 0 1 17 13.5h4.75M2.25 13.5l2.48-7.45A2.25 2.25 0 0 1 6.87 4.5h10.26a2.25 2.25 0 0 1 2.14 1.55l2.48 7.45m-19.5 0v3.75A2.25 2.25 0 0 0 4.5 19.5h15a2.25 2.25 0 0 0 2.25-2.25V13.5');
export const PaperAirplaneIcon = icon('PaperAirplaneIcon', 'M6 12 3.27 3.13A59.77 59.77 0 0 1 21.49 12 59.77 59.77 0 0 1 3.27 20.87L5.99 12Zm0 0h7.5');
