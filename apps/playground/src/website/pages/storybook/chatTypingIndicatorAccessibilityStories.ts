// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, onBeforeUnmount, onMounted, ref} from 'vue';
import {useAnnounce} from '@syntrofic/core/hooks';
import {ChatTypingIndicator} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';
import {story} from './tableSatelliteStoryHelpers';

export default [
  story('ChatTypingEmptyToMessage', () => {
    const root = ref<HTMLElement | null>(null);
    const names = ref<string[]>([]);
    const ready = ref(false);
    const announce = useAnnounce();
    let cancel: (() => void) | undefined;
    onMounted(() => {
      const view = root.value?.ownerDocument.defaultView;
      if (!view) return;
      announce('Preparing status channel', 'polite');
      let second = 0;
      const first = view.requestAnimationFrame(() => {
        second = view.requestAnimationFrame(() => {
          announce('', 'polite');
          ready.value = true;
        });
      });
      cancel = () => {
        view.cancelAnimationFrame(first);
        view.cancelAnimationFrame(second);
      };
    });
    onBeforeUnmount(() => cancel?.());
    const transition = (name: string, next: string[]) => h('button', {
      'data-testid': 'status-transition-' + name, type: 'button', onClick: () => { names.value = next; },
    }, name);
    return () => h('div', {ref: root}, [
      h('span', {'data-a11y-ready': String(ready.value), hidden: true}),
      h('button', {'data-a11y-relation': 'focus-anchor', type: 'button'}, 'Keep focus'),
      transition('show', ['Ana']), transition('replace', ['Ana', 'Ben']), transition('clear', []),
      h(ChatTypingIndicator, {names: names.value}),
    ]);
  }, {title: 'ChatTypingIndicator announcement channel — chat-typing-empty-to-message'}),
] satisfies readonly Fixture[];
