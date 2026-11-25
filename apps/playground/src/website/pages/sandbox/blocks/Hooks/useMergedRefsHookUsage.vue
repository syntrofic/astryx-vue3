<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {defineComponent, h, ref, watchPostEffect, type PropType} from 'vue';
import {Button, Card, VStack, useMergedRefs, type VueRef} from '@syntrofic/core';

const area = ref<HTMLTextAreaElement | null>(null);
const value = ref('This box keeps its own ref to measure and grow. The button focuses it through the forwarded ref.');

const AutoGrowTextArea = defineComponent({
  props: {
    value: {type: String, required: true},
    forward: {type: [Object, Function] as PropType<VueRef<HTMLTextAreaElement>>, required: true},
  },
  emits: ['change'],
  setup(props, {emit}) {
    const kept = ref<HTMLTextAreaElement | null>(null);
    const shared = useMergedRefs(props.forward, kept);
    watchPostEffect(() => {
      // The height must be measured after a change is committed to the DOM.
      void props.value;
      const el = kept.value;
      if (!el) return;
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight}px`;
    });
    return () => h('textarea', {
      ref: shared,
      value: props.value,
      onInput: (event: Event) => emit('change', (event.target as HTMLTextAreaElement).value),
      rows: 1,
      'aria-label': 'Auto-growing message',
      placeholder: 'Type — the box grows itself',
      style: {
        width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid',
        resize: 'none', overflow: 'hidden', fontFamily: 'inherit', fontSize: '14px',
        lineHeight: '20px', color: 'inherit', background: 'transparent',
      },
    });
  },
});

function setArea(element: HTMLTextAreaElement | null): void {
  area.value = element;
}
</script>

<template>
  <Card :width="360" :padding="4">
    <VStack :gap="3">
      <AutoGrowTextArea :forward="setArea" :value="value" @change="value = $event" />
      <Button label="Focus via forwarded ref" size="sm" @click="area?.focus()" />
    </VStack>
  </Card>
</template>
