import {defineComponent, h} from 'vue';

export const ArrowRightIcon = defineComponent({
  setup: () => () => h('svg', {viewBox: '0 0 20 20', fill: 'currentColor'}, [
    h('path', {d: 'M3.25 10a.75.75 0 0 1 .75-.75h10.19l-3.22-3.22a.75.75 0 0 1 1.06-1.06l4.5 4.5a.75.75 0 0 1 0 1.06l-4.5 4.5a.75.75 0 1 1-1.06-1.06l3.22-3.22H4a.75.75 0 0 1-.75-.75Z'}),
  ]),
});
