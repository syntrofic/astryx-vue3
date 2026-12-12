// Copyright (c) Meta Platforms, Inc. and affiliates.
// Shared by the visible detail panel and child-loading status row.
import {defineComponent, h, onMounted, watch} from 'vue';
import {useAnnounce} from '@syntrofic/core/composables';
import {Banner} from '@syntrofic/core/Banner';
import {Button} from '@syntrofic/core/Button';
import {Spinner} from '@syntrofic/core/Spinner';
import {Text} from '@syntrofic/core/Text';

export const LoadStatus = defineComponent({
  name: 'TableLoadStatus',
  props: {
    failed: Boolean,
    loadingLabel: {type: String, required: true},
    errorLabel: {type: String, required: true},
    retryLabel: {type: String, required: true},
    onRetry: {type: Function, required: true},
  },
  setup(props) {
    const announce = useAnnounce();
    // Only visible rows announce. A collapsed parent removes this component.
    onMounted(() => watch(
      () => props.failed ? props.errorLabel : props.loadingLabel,
      label => { if (label) announce(label, props.failed ? 'assertive' : 'polite'); },
      {immediate: true},
    ));
    return () => props.failed
      ? h(Banner, {
          status: 'error', title: props.errorLabel,
          endContent: h(Button, {label: props.retryLabel, size: 'sm', onClick: (event: MouseEvent) => props.onRetry(event)}),
        })
      : h('span', {style: {display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--spacing-2)'}}, [
          h(Spinner, {size: 'sm', 'aria-hidden': 'true'}),
          h(Text, {type: 'body', weight: 'bold'}, () => props.loadingLabel),
        ]);
  },
});
