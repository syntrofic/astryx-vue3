<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {nextTick, onUnmounted, ref, watchEffect} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import styles from './MotionLab.module.css';
import {useMotionLab} from './motionLabStore';

const props = defineProps<{mode: 'before' | 'after'}>();
const {isLooping, reducedMotion, scaledMs, replayNonce} = useMotionLab();
const stage = ref<HTMLElement | null>(null);
const trigger = ref<HTMLElement | null>(null);
const panel = ref<HTMLElement | null>(null);
const ring = ref<HTMLElement | null>(null);
const opened = ref(false);
const ringOn = ref(false);
let manual = false;
let cycleClose: ReturnType<typeof setTimeout> | undefined;
let focusReturn: ReturnType<typeof setTimeout> | undefined;
let hideRing: ReturnType<typeof setTimeout> | undefined;

function placeRing() {
  if (!stage.value || !ring.value || !trigger.value) return;
  const stageRect = stage.value.getBoundingClientRect();
  const triggerRect = trigger.value.getBoundingClientRect();
  Object.assign(ring.value.style, {
    left: `${triggerRect.left - stageRect.left - 3}px`,
    top: `${triggerRect.top - stageRect.top - 3}px`,
    width: `${triggerRect.width + 6}px`,
    height: `${triggerRect.height + 6}px`,
  });
}

function show(byUser: boolean) {
  clearTimeout(cycleClose);
  clearTimeout(focusReturn);
  clearTimeout(hideRing);
  manual = byUser;
  ringOn.value = false;
  opened.value = true;
  if (byUser) void nextTick(() => { if (opened.value) panel.value?.querySelector('button')?.focus(); });
}

function close() {
  if (!opened.value) return;
  clearTimeout(cycleClose);
  const returnFocus = manual || panel.value?.contains(document.activeElement);
  opened.value = false;
  manual = false;
  const delay = props.mode === 'before' || reducedMotion.value === 'delete' ? 0 : scaledMs('--duration-exit');
  focusReturn = setTimeout(() => {
    if (returnFocus) trigger.value?.querySelector('button')?.focus();
    placeRing();
    ringOn.value = true;
    hideRing = setTimeout(() => { ringOn.value = false; }, 700);
  }, delay);
}

watchEffect(onCleanup => {
  void replayNonce.value;
  if (!isLooping.value) return;
  const overlay = scaledMs('--duration-overlay');
  function cycle() {
    if (manual) return;
    show(false);
    cycleClose = setTimeout(close, Math.max(1100, overlay + 700));
  }
  cycle();
  const tick = setInterval(cycle, Math.max(3200, overlay * 2 + 2600));
  onCleanup(() => {
    clearInterval(tick);
    clearTimeout(cycleClose);
    if (opened.value && !manual) close();
  });
}, {flush: 'post'});

onUnmounted(() => {
  clearTimeout(cycleClose);
  clearTimeout(focusReturn);
  clearTimeout(hideRing);
});
</script>

<template>
  <div ref="stage" :class="[styles.stage, styles.stageTall]" @keydown.esc.stop="close">
    <div ref="trigger">
      <Button variant="secondary" size="sm" label="Open dialog" :aria-expanded="opened" :on-click="() => show(true)" />
    </div>
    <div :data-open="opened" :class="[styles.scrim, mode === 'after' ? styles.scrimAfter : styles.scrimBefore]" aria-hidden="true" @click="close" />
    <div ref="panel" role="dialog" aria-label="Delete workspace?" :data-open="opened" :inert="!opened"
      :class="[styles.dialog, mode === 'after' ? styles.dialogAfter : styles.dialogBefore]">
      <Card :padding="4">
        <VStack :gap="2">
          <Text weight="semibold">Delete workspace?</Text>
          <Text type="supporting" color="secondary">This cannot be undone.</Text>
          <HStack :gap="1.5">
            <Button size="sm" variant="ghost" label="Cancel" :on-click="close" />
            <Button size="sm" variant="destructive" label="Delete" :on-click="close" />
          </HStack>
        </VStack>
      </Card>
    </div>
    <div ref="ring" :class="[styles.focusMarker, ringOn && styles.focusMarkerOn]" aria-hidden="true" />
  </div>
</template>
