// Heroicons v2.2.0, MIT license.
import {defineComponent, h} from 'vue';

export const BoldIcon = defineComponent({
  name: 'BoldIcon',
  setup: () => () => h('svg', {width: '1em', height: '1em', ...{"fill":"none","viewBox":"0 0 24 24","stroke-width":"1.5","stroke":"currentColor","aria-hidden":"true"}}, [
    h('path', {"stroke-linejoin":"round","d":"M6.75 3.744h-.753v8.25h7.125a4.125 4.125 0 0 0 0-8.25H6.75Zm0 0v.38m0 16.122h6.747a4.5 4.5 0 0 0 0-9.001h-7.5v9h.753Zm0 0v-.37m0-15.751h6a3.75 3.75 0 1 1 0 7.5h-6m0-7.5v7.5m0 0v8.25m0-8.25h6.375a4.125 4.125 0 0 1 0 8.25H6.75m.747-15.38h4.875a3.375 3.375 0 0 1 0 6.75H7.497v-6.75Zm0 7.5h5.25a3.75 3.75 0 0 1 0 7.5h-5.25v-7.5Z"}),
  ]),
});

export const ItalicIcon = defineComponent({
  name: 'ItalicIcon',
  setup: () => () => h('svg', {width: '1em', height: '1em', ...{"fill":"none","viewBox":"0 0 24 24","stroke-width":"1.5","stroke":"currentColor","aria-hidden":"true"}}, [
    h('path', {"stroke-linecap":"round","stroke-linejoin":"round","d":"M5.248 20.246H9.05m0 0h3.696m-3.696 0 5.893-16.502m0 0h-3.697m3.697 0h3.803"}),
  ]),
});

export const UnderlineIcon = defineComponent({
  name: 'UnderlineIcon',
  setup: () => () => h('svg', {width: '1em', height: '1em', ...{"fill":"none","viewBox":"0 0 24 24","stroke-width":"1.5","stroke":"currentColor","aria-hidden":"true"}}, [
    h('path', {"stroke-linecap":"round","stroke-linejoin":"round","d":"M17.995 3.744v7.5a6 6 0 1 1-12 0v-7.5m-2.25 16.502h16.5"}),
  ]),
});

export const ListIcon = defineComponent({
  name: 'ListIcon',
  setup: () => () => h('svg', {width: '1em', height: '1em', ...{"fill":"none","viewBox":"0 0 24 24","stroke-width":"1.5","stroke":"currentColor","aria-hidden":"true"}}, [
    h('path', {"stroke-linecap":"round","stroke-linejoin":"round","d":"M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0ZM3.75 12h.007v.008H3.75V12Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm-.375 5.25h.007v.008H3.75v-.008Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"}),
  ]),
});

export const LinkIcon = defineComponent({
  name: 'LinkIcon',
  setup: () => () => h('svg', {width: '1em', height: '1em', ...{"fill":"none","viewBox":"0 0 24 24","stroke-width":"1.5","stroke":"currentColor","aria-hidden":"true"}}, [
    h('path', {"stroke-linecap":"round","stroke-linejoin":"round","d":"M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 0 1.242 7.244"}),
  ]),
});

export const ImageIcon = defineComponent({
  name: 'ImageIcon',
  setup: () => () => h('svg', {width: '1em', height: '1em', ...{"fill":"none","viewBox":"0 0 24 24","stroke-width":"1.5","stroke":"currentColor","aria-hidden":"true"}}, [
    h('path', {"stroke-linecap":"round","stroke-linejoin":"round","d":"m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"}),
  ]),
});

export const InboxIcon = defineComponent({
  name: 'InboxIcon',
  setup: () => () => h('svg', {width: '1em', height: '1em', ...{"fill":"none","viewBox":"0 0 24 24","stroke-width":"1.5","stroke":"currentColor","aria-hidden":"true"}}, [
    h('path', {"stroke-linecap":"round","stroke-linejoin":"round","d":"M2.25 13.5h3.86a2.25 2.25 0 0 1 2.012 1.244l.256.512a2.25 2.25 0 0 0 2.013 1.244h3.218a2.25 2.25 0 0 0 2.013-1.244l.256-.512a2.25 2.25 0 0 1 2.013-1.244h3.859m-19.5.338V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18v-4.162c0-.224-.034-.447-.1-.661L19.24 5.338a2.25 2.25 0 0 0-2.15-1.588H6.911a2.25 2.25 0 0 0-2.15 1.588L2.35 13.177a2.25 2.25 0 0 0-.1.661Z"}),
  ]),
});
