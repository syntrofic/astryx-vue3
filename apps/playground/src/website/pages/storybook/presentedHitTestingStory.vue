<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref, shallowRef, watch} from 'vue';
import {Button, GestureHost, Heading, HStack, PanGestureRecognizer, TapGestureRecognizer, Text, VStack} from '@syntrofic/core';
import {createMotionEngine, defaultPrefersReducedMotion} from '@syntrofic/core/motion';

const SPRING = {response: 3, dampingRatio: 1} as const;
const rows = Array.from({length: 40}, (_, index) => index + 1);
const scrim = shallowRef<HTMLDivElement>();
const sheet = shallowRef<HTMLElement>();
const done = shallowRef<HTMLDivElement>();
const correction = ref(true);
const reducedMotion = ref(false);
const iosWebKit = ref(false);
const log = ref<string[]>([]);
const doneClicks = ref(0);
const scrimTaps = ref(0);
const panY = ref(0);
const scrolled = ref<number>();
let scrollAtTouch: number | undefined;
let animator: ReturnType<typeof createMotionEngine> | undefined;

function record(line: string) {
  const at = (performance.now() / 1000).toFixed(2);
  log.value = [`${at} s: ${line}`, ...log.value].slice(0, 3);
}
function touchStart(event: TouchEvent) {
  const target = event.target;
  const part = !(target instanceof Node) ? 'nothing' : done.value?.contains(target) ? 'Done'
    : sheet.value?.contains(target) ? 'the sheet' : scrim.value?.contains(target) ? 'the scrim' : 'the page';
  record(`touch-down: the engine hit-tested ${part}`);
  if (event.touches.length === 1) scrollAtTouch = window.scrollY;
}
function touchFinish(event: TouchEvent) {
  if (scrollAtTouch === undefined || event.touches.length) return;
  scrolled.value = Math.round(Math.abs(window.scrollY - scrollAtTouch));
  scrollAtTouch = undefined;
}

onMounted(() => {
  const {userAgent, platform, maxTouchPoints} = navigator;
  iosWebKit.value = /AppleWebKit/.test(userAgent) && !/CriOS|FxiOS|EdgiOS/.test(userAgent)
    && (/iPad|iPhone|iPod/.test(userAgent) || (platform === 'MacIntel' && maxTouchPoints > 1));
  reducedMotion.value = defaultPrefersReducedMotion();
  if (sheet.value) animator = createMotionEngine(sheet.value);
  watch(correction, (enabled, _, cleanup) => {
    if (!scrim.value || !sheet.value) return;
    const host = new GestureHost(document, {presentedHitTesting: enabled ? 'auto' : 'never'});
    const tap = new TapGestureRecognizer({name: 'scrim'});
    const pan = new PanGestureRecognizer({name: 'sheet', direction: 'down'});
    let caught: number | undefined;
    const stopTap = tap.addTransitionListener((_recognizer, _from, state) => {
      if (state === 'ended') {
        scrimTaps.value++;
        record('the scrim took a tap');
      }
    });
    const stopPan = pan.addListener(recognizer => {
      if (!animator) return;
      if (recognizer.state === 'began') {
        caught = animator.get('y');
        animator.set({y: caught});
        record('the sheet’s pan began');
      } else if (recognizer.state === 'changed' && caught !== undefined) {
        const translation = recognizer.translation().y;
        animator.set({y: Math.max(0, caught + translation)});
        panY.value = Math.round(translation);
      } else if ((recognizer.state === 'ended' || recognizer.state === 'cancelled') && caught !== undefined) {
        caught = undefined;
        record(`the sheet’s pan ${recognizer.state}`);
        animator.animate({y: 0}, {spring: SPRING});
      }
    });
    const detachScrim = host.attach(scrim.value, tap);
    const detachSheet = host.attach(sheet.value, pan);
    cleanup(() => {detachScrim(); detachSheet(); stopTap(); stopPan();});
  }, {immediate: true});
});
onBeforeUnmount(() => {animator?.dispose(); animator = undefined;});

function replay() {
  if (!animator || !sheet.value) return;
  animator.set({y: sheet.value.offsetHeight + 48});
  animator.animate({y: 0}, {spring: SPRING});
  record('Replay: the sheet springs up');
}
function clickDone() {
  doneClicks.value++;
  record('Done clicked');
}
</script>

<template>
  <div class="hit-test-page" @touchstart.capture="touchStart" @touchend.capture="touchFinish" @touchcancel.capture="touchFinish">
    <VStack :gap="1" class="hit-test-bar">
      <HStack :gap="3" v-align="center" h-align="between" wrap="wrap">
        <Heading :level="1">Presented hit testing</Heading>
        <HStack :gap="3" v-align="center">
          <label><input v-model="correction" type="checkbox" /> Correction</label>
          <Button label="Replay" variant="primary" size="sm" @click="replay" />
        </HStack>
      </HStack>
      <Text v-if="reducedMotion" type="supporting" color="primary">
        Reduce Motion is on, so the sheet does not move and there is nothing to check. Turn Reduce Motion off and reload.
      </Text>
      <Text v-else type="supporting">
        Press Replay, then tap Done or drag the sheet down while it rises
        ({{ iosWebKit ? 'engine: iOS WebKit, so the correction applies' : 'engine: not iOS WebKit, so the switch changes nothing here' }}).
      </Text>
      <Text type="supporting" color="primary">
        Done clicked {{ doneClicks }} · scrim took {{ scrimTaps }} · pan {{ panY }} px ·
        page scrolled {{ scrolled == null ? '–' : `${scrolled} px` }} in the last touch
      </Text>
      <VStack :gap="0">
        <Text v-for="line in log" :key="line" type="code" size="xsm">{{ line }}</Text>
      </VStack>
    </VStack>
    <VStack :gap="2" class="hit-test-rows">
      <Text v-for="row in rows" :key="row" color="secondary">Row {{ row }} of the page behind the sheet</Text>
    </VStack>
    <div ref="scrim" class="hit-test-scrim" aria-hidden="true" />
    <section ref="sheet" class="hit-test-sheet" aria-label="Sheet">
      <VStack :gap="2">
        <HStack :gap="2" v-align="center" h-align="between">
          <Heading :level="2">Sheet</Heading>
          <div ref="done"><Button label="Done" @click="clickDone" /></div>
        </HStack>
        <Text type="supporting">Drag me down while I move: the pan catches me where I am drawn.</Text>
      </VStack>
    </section>
  </div>
</template>

<style scoped>
.hit-test-page {min-height: 100vh; background-color: var(--color-background-surface);}
.hit-test-bar {
  position: sticky; top: 0; z-index: 3; padding: var(--spacing-2) var(--spacing-3);
  background-color: var(--color-background-surface); border-bottom: 1px solid var(--color-border);
}
.hit-test-rows {padding: var(--spacing-4);}
.hit-test-scrim {position: fixed; inset: 0; z-index: 1; background-color: var(--color-overlay);}
.hit-test-sheet {
  position: fixed; inset-inline: 0; bottom: 0; z-index: 2; height: 240px; padding: var(--spacing-4);
  background-color: var(--color-background-surface); border-start-start-radius: var(--radius-element);
  border-start-end-radius: var(--radius-element); box-shadow: var(--shadow-high);
}
</style>
