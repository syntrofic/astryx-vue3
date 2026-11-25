// Heroicons v2.2.0, MIT license.
import {defineComponent, h} from 'vue';

export const AddIcon = defineComponent({
  name: 'AddIcon',
  setup: () => () => h('svg', {width: '1em', height: '1em', ...{"fill":"none","viewBox":"0 0 24 24","stroke-width":"1.5","stroke":"currentColor","aria-hidden":"true"}}, [
    h('path', {"stroke-linecap":"round","stroke-linejoin":"round","d":"M12 4.5v15m7.5-7.5h-15"}),
  ]),
});
