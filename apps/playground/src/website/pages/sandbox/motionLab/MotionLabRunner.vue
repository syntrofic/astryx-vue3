<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, onBeforeUnmount, onMounted, useTemplateRef, watch} from 'vue';
import {useMotionLab} from './motionLabStore';
import {createSpring} from './spring';
import styles from './MotionLab.module.css';

const props = withDefaults(defineProps<{
  durationToken?: string; easeToken?: string; auto?: boolean;
  spring?: {duration: number; bounce: number}; interruptible?: boolean;
}>(), {auto: true});
const {scaledMs, rawToken, speed, reducedMotion, isLooping, replayNonce} = useMotionLab();
const track = useTemplateRef<HTMLDivElement>('track');
const dot = useTemplateRef<HTMLSpanElement>('dot');
let isOut = false;
let animation: Animation | undefined;
const spec = computed(() => {
  if (props.spring === undefined) {
    const duration = scaledMs(props.durationToken ?? '');
    return {duration, easing: rawToken(props.easeToken ?? '') || 'linear', padding: 36, period: duration};
  }
  const spring = createSpring(props.spring.duration, props.spring.bounce);
  const period = spring.duration * 1000 * speed.value;
  return {
    duration: reducedMotion.value === 'off' ? period : 1,
    easing: reducedMotion.value === 'off' ? spring.linear() : 'linear',
    padding: 52,
    period,
  };
});

function animate(from: number, target: number) {
  if (!dot.value) return;
  animation?.cancel();
  animation = dot.value.animate(
    [{transform: `translateX(${from}px)`}, {transform: `translateX(${target}px)`}],
    {duration: Math.max(1, spec.value.duration), easing: spec.value.easing, fill: 'both'},
  );
}

function travel() {
  return Math.max(0, (track.value?.clientWidth ?? 0) - spec.value.padding);
}

function run() {
  animate(0, travel());
}

function toggle() {
  const element = dot.value;
  const view = element?.ownerDocument.defaultView;
  if (!element || !view) return;
  isOut = !isOut;
  const start = new DOMMatrixReadOnly(view.getComputedStyle(element).transform).m41;
  animate(start, isOut ? travel() : 0);
}
defineExpose({toggle});

onMounted(() => {
  if (props.interruptible) return;
  watch([spec, replayNonce], run, {immediate: true, flush: 'post'});
  watch([spec, isLooping, () => props.auto], (_, __, onCleanup) => {
    if (!props.auto || !isLooping.value) return;
    const timer = window.setInterval(run, Math.max(900, spec.value.period + 900));
    onCleanup(() => window.clearInterval(timer));
  }, {immediate: true});
});
onBeforeUnmount(() => animation?.cancel());
</script>

<template>
  <div ref="track" :class="styles.runner"><span ref="dot" :class="styles.runnerDot" /></div>
</template>
