// Heroicons v2.2.0, MIT license.
import {defineComponent, h} from 'vue';

export const SparklesIcon = defineComponent({
  name: 'SparklesIcon',
  setup: () => () => h('svg', {width: '1em', height: '1em', ...{"viewBox":"0 0 24 24","fill":"currentColor","aria-hidden":"true"}}, [
    h('path', {"fill-rule":"evenodd","d":"M9 4.5a.75.75 0 0 1 .721.544l.813 2.846a3.75 3.75 0 0 0 2.576 2.576l2.846.813a.75.75 0 0 1 0 1.442l-2.846.813a3.75 3.75 0 0 0-2.576 2.576l-.813 2.846a.75.75 0 0 1-1.442 0l-.813-2.846a3.75 3.75 0 0 0-2.576-2.576l-2.846-.813a.75.75 0 0 1 0-1.442l2.846-.813A3.75 3.75 0 0 0 7.466 7.89l.813-2.846A.75.75 0 0 1 9 4.5ZM18 1.5a.75.75 0 0 1 .728.568l.258 1.036c.236.94.97 1.674 1.91 1.91l1.036.258a.75.75 0 0 1 0 1.456l-1.036.258c-.94.236-1.674.97-1.91 1.91l-.258 1.036a.75.75 0 0 1-1.456 0l-.258-1.036a2.625 2.625 0 0 0-1.91-1.91l-1.036-.258a.75.75 0 0 1 0-1.456l1.036-.258a2.625 2.625 0 0 0 1.91-1.91l.258-1.036A.75.75 0 0 1 18 1.5ZM16.5 15a.75.75 0 0 1 .712.513l.394 1.183c.15.447.5.799.948.948l1.183.395a.75.75 0 0 1 0 1.422l-1.183.395c-.447.15-.799.5-.948.948l-.395 1.183a.75.75 0 0 1-1.422 0l-.395-1.183a1.5 1.5 0 0 0-.948-.948l-1.183-.395a.75.75 0 0 1 0-1.422l1.183-.395c.447-.15.799-.5.948-.948l.395-1.183A.75.75 0 0 1 16.5 15Z","clip-rule":"evenodd"}),
  ]),
});

export const CheckIcon = defineComponent({
  name: 'CheckIcon',
  setup: () => () => h('svg', {width: '1em', height: '1em', ...{"viewBox":"0 0 24 24","fill":"currentColor","aria-hidden":"true"}}, [
    h('path', {"fill-rule":"evenodd","d":"M19.916 4.626a.75.75 0 0 1 .208 1.04l-9 13.5a.75.75 0 0 1-1.154.114l-6-6a.75.75 0 0 1 1.06-1.06l5.353 5.353 8.493-12.74a.75.75 0 0 1 1.04-.207Z","clip-rule":"evenodd"}),
  ]),
});

export const SendIcon = defineComponent({
  name: 'SendIcon',
  setup: () => () => h('svg', {width: '1em', height: '1em', ...{"viewBox":"0 0 24 24","fill":"currentColor","aria-hidden":"true"}}, [
    h('path', {"d":"M3.478 2.404a.75.75 0 0 0-.926.941l2.432 7.905H13.5a.75.75 0 0 1 0 1.5H4.984l-2.432 7.905a.75.75 0 0 0 .926.94 60.519 60.519 0 0 0 18.445-8.986.75.75 0 0 0 0-1.218A60.517 60.517 0 0 0 3.478 2.404Z"}),
  ]),
});

export const ErrorIcon = defineComponent({
  name: 'ErrorIcon',
  setup: () => () => h('svg', {width: '1em', height: '1em', ...{"fill":"none","viewBox":"0 0 24 24","stroke-width":"1.5","stroke":"currentColor","aria-hidden":"true"}}, [
    h('path', {"stroke-linecap":"round","stroke-linejoin":"round","d":"m9.75 9.75 4.5 4.5m0-4.5-4.5 4.5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"}),
  ]),
});
