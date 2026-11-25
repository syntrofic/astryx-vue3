<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, nextTick, onUnmounted, ref, watchEffect} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Grid} from '@syntrofic/core/Grid';
import {Slider} from '@syntrofic/core/Slider';
import {Switch} from '@syntrofic/core/Switch';
import {Text} from '@syntrofic/core/Text';
import {VStack} from '@syntrofic/core/Stack';
import {useMotionLab} from './motionLabStore';
import styles from './MotionLab.module.css';

const {speed, isLooping, replayNonce} = useMotionLab();
const slide = ref(410);
const timer = ref(250);
const derived = ref(false);
const opened = ref(true);
const cut = ref(false);
const slideProgress = ref(0);
const timerProgress = ref(0);
const panel = ref<HTMLElement | null>(null);
const effectiveTimer = computed(() => derived.value ? slide.value : timer.value);
const completed = computed(() => Math.min(100, effectiveTimer.value / slide.value * 100));
const slideRun = computed(() => slide.value * speed.value);
const timerRun = computed(() => effectiveTimer.value * speed.value);
let beforeExit: ReturnType<typeof setTimeout> | undefined;
let removeTimer: ReturnType<typeof setTimeout> | undefined;
let frame = 0;
let cycle = 0;

function clear() {
  cycle++;
  clearTimeout(beforeExit);
  clearTimeout(removeTimer);
  cancelAnimationFrame(frame);
}

function play() {
  clear();
  const current = cycle;
  const slideDuration = slideRun.value;
  const timerDuration = timerRun.value;
  const waitForTransition = derived.value;
  cut.value = false;
  opened.value = true;
  slideProgress.value = 0;
  timerProgress.value = 0;

  beforeExit = setTimeout(async () => {
    opened.value = false;
    const start = performance.now();
    function step(now: number) {
      const elapsed = now - start;
      slideProgress.value = Math.min(100, elapsed / Math.max(1, slideDuration) * 100);
      timerProgress.value = Math.min(100, elapsed / Math.max(1, timerDuration) * 100);
      if (elapsed < Math.max(slideDuration, timerDuration)) frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
    if (waitForTransition) {
      await nextTick();
      if (current !== cycle) return;
      const animations = panel.value?.getAnimations() ?? [];
      void Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
        if (current === cycle) cut.value = true;
      });
    } else {
      removeTimer = setTimeout(() => { cut.value = true; }, timerDuration);
    }
  }, 700);
}
watchEffect(onCleanup => {
  void replayNonce.value;
  const period = Math.max(2600, slideRun.value + timerRun.value + 1400);
  play();
  if (!isLooping.value) return;
  const run = setInterval(play, period);
  onCleanup(() => { clearInterval(run); });
}, {flush: 'post'});
onUnmounted(clear);
</script>

<template>
  <VStack :gap="3" style="width: 100%">
    <div :class="[styles.stage, styles.stageBlock]">
      <VStack :gap="1" style="padding: 14px; max-width: 34%">
        <Text type="supporting" color="secondary">Page behind</Text>
      </VStack>
      <div ref="panel" :data-open="opened" :style="{'--drawer-slide': slideRun + 'ms'}" :class="[styles.drawer, cut && styles.drawerCut]">
        <VStack :gap="1">
          <Text weight="semibold">Drawer</Text>
          <Text type="supporting" color="secondary">Slides on --ease-drawer. {{ derived ? 'Removed when its transition finishes.' : 'Removed by a timer that does not know about it.' }}</Text>
        </VStack>
      </div>
    </div>
    <Grid :columns="{minWidth: 260}" :gap="3">
      <VStack :gap="1">
        <Text type="supporting" weight="semibold">Slide — {{ slide }}ms</Text>
        <span :class="styles.track"><span :class="[styles.trackFill, styles.trackSlide]" :style="{width: slideProgress + '%'}" /></span>
      </VStack>
      <VStack :gap="1">
        <Text type="supporting" weight="semibold">Unmount timer — {{ effectiveTimer }}ms</Text>
        <span :class="styles.track"><span :class="[styles.trackFill, styles.trackTimer]" :style="{width: timerProgress + '%'}" /></span>
      </VStack>
    </Grid>
    <Text style="font-family: var(--font-family-code); font-size: 13px">
      {{ completed >= 100 ? 'The panel survives its whole exit — 100% of the slide runs.' : `The panel is removed at ${Math.round(completed)}% of its travel. ${Math.round(100 - completed)}% of the exit never runs.` }}
    </Text>
    <Slider label="Slide duration" :value="slide" :min="150" :max="800" :step="10" value-display="text" :format-value="value => value + 'ms'" :on-change="value => slide = value" />
    <Slider label="Unmount timer" :value="timer" :min="50" :max="800" :step="10" value-display="text" :format-value="value => value + 'ms'" :on-change="value => timer = value" />
    <Switch label="Derive the timer from the transition" description="What the fix does: the panel unmounts when its own animation finishes, so the two numbers cannot drift apart."
      :value="derived" :on-change="value => derived = value" />
    <Button v-if="!isLooping" label="Replay" size="sm" variant="secondary" :on-click="play" />
  </VStack>
</template>
