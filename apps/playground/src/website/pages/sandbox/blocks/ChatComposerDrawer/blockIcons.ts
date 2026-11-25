// Heroicons v2.2.0, MIT license.
import {defineComponent, h} from 'vue';

export const AttachIcon = defineComponent({
  name: 'AttachIcon',
  setup: () => () => h('svg', {width: '1em', height: '1em', ...{"fill":"none","viewBox":"0 0 24 24","stroke-width":"1.5","stroke":"currentColor","aria-hidden":"true"}}, [
    h('path', {"stroke-linecap":"round","stroke-linejoin":"round","d":"m18.375 12.739-7.693 7.693a4.5 4.5 0 0 1-6.364-6.364l10.94-10.94A3 3 0 1 1 19.5 7.372L8.552 18.32m.009-.01-.01.01m5.699-9.941-7.81 7.81a1.5 1.5 0 0 0 2.112 2.13"}),
  ]),
});

export const MentionIcon = defineComponent({
  name: 'MentionIcon',
  setup: () => () => h('svg', {width: '1em', height: '1em', ...{"fill":"none","viewBox":"0 0 24 24","stroke-width":"1.5","stroke":"currentColor","aria-hidden":"true"}}, [
    h('path', {"stroke-linecap":"round","stroke-linejoin":"round","d":"M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0Zm0 0c0 1.657 1.007 3 2.25 3S21 13.657 21 12a9 9 0 1 0-2.636 6.364M16.5 12V8.25"}),
  ]),
});
