// Heroicons v2.2.0, MIT license.
import {defineComponent, h} from 'vue';

export const SearchIcon = defineComponent({
  name: 'SearchIcon',
  setup: () => () => h('svg', {width: '1em', height: '1em', ...{"fill":"none","viewBox":"0 0 24 24","stroke-width":"1.5","stroke":"currentColor","aria-hidden":"true"}}, [
    h('path', {"stroke-linecap":"round","stroke-linejoin":"round","d":"m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"}),
  ]),
});
