<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {defineComponent, h, ref, shallowRef, watchPostEffect} from 'vue';
import {Card, Center, HStack, createPanGesture, usePanGesture, type PanGestureEvent} from '@syntrofic/core';

const rest = {x: 0, y: 0, held: false};

const DraggableBox = defineComponent({
  props: {factory: Boolean},
  setup(props) {
    const element = shallowRef<HTMLElement | null>(null);
    const drag = ref(rest);
    function bindCard(instance: unknown): void {
      element.value = (instance as {el?: HTMLElement} | null)?.el ?? null;
    }
    function onPan({state, translation}: PanGestureEvent): void {
      drag.value = state === 'began' || state === 'changed' ? {...translation, held: true} : rest;
    }
    if (props.factory) {
      watchPostEffect(onCleanup => {
        if (!element.value) return;
        const pan = createPanGesture(element.value, {onPan});
        onCleanup(() => pan.destroy());
      });
    } else {
      usePanGesture(element, {onPan});
    }
    return () => h(Center, {width: 'min(280px, 80vw)', height: 180, class: 'pan-demo-stage'}, () =>
      h(Card, {
        ref: bindCard,
        padding: 6,
        elevation: 'med',
        class: ['pan-demo-box', !drag.value.held && 'pan-demo-box--rest'],
        style: {translate: `${drag.value.x}px ${drag.value.y}px`},
      }, () => props.factory ? 'createPanGesture' : 'usePanGesture'));
  },
});
</script>

<template>
  <HStack :gap="6" wrap="wrap" justify="center">
    <DraggableBox />
    <DraggableBox factory />
  </HStack>
</template>

<style>
.pan-demo-stage { background-color: var(--color-neutral); border-radius: var(--radius-container); }
.pan-demo-box { cursor: grab; user-select: none; }
.pan-demo-box--rest { transition: translate var(--duration-medium) var(--ease-move); }
@media (prefers-reduced-motion: reduce) {
  .pan-demo-box--rest { transition: none; }
}
</style>
