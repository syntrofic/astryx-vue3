<script setup lang="ts">
import {computed, ref, watchEffect} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Text} from '@syntrofic/core/Text';
import {VStack} from '@syntrofic/core/Stack';
import MotionLoopRig from './MotionLoopRig.vue';
import {parseMs, useMotionLab} from './motionLabStore';

const props = defineProps<{criterion: string; side: 'before' | 'after' | 'other'}>();
const {scaledMs, reducedMotion, rawToken, replayNonce, isLooping, setToken} = useMotionLab();
const active = ref(false);
const runner = ref<HTMLElement | null>(null);
const animationID = ref(0);
const selected = ref(0);
const hovering = ref(false);
const moving = computed(() => reducedMotion.value === 'off');
const duration = computed(() => reducedMotion.value === 'delete' ? 0 : scaledMs(
  props.criterion === 'semantic' ? '--duration-exit' : '--duration-enter',
));
const styles = computed(() => ({
  '--rubric-time': `${duration.value}ms`,
  '--rubric-ease': props.criterion === 'semantic' && props.side === 'after' ? 'var(--ease-exit)' : 'var(--ease-entry)',
  '--rubric-travel': moving.value ? '1' : '0',
}));
const budget = computed(() => parseMs(rawToken('--duration-enter')));
const isRunner = computed(() => props.criterion === 'semantic' || props.criterion === 'budget');
const easeToken = computed(() => props.criterion === 'semantic' && props.side === 'after' ? '--ease-exit' : '--ease-entry');

function run() {
  const dot = runner.value;
  const track = dot?.parentElement;
  if (!dot || !track || typeof dot.animate !== 'function') return;
  for (const animation of dot.getAnimations()) animation.cancel();
  const distance = moving.value ? Math.max(0, track.clientWidth - 36) : 0;
  dot.animate([{transform: 'translateX(0)'}, {transform: `translateX(${distance}px)`}], {
    duration: Math.max(1, duration.value),
    easing: rawToken(easeToken.value) || 'linear',
    fill: 'both',
  });
}

watchEffect(onCleanup => {
  if (!isRunner.value || !runner.value) return;
  void replayNonce.value;
  run();
  if (!isLooping.value) return;
  const interval = window.setInterval(run, Math.max(900, duration.value + 900));
  onCleanup(() => { window.clearInterval(interval); });
}, {flush: 'post'});

function play() {
  if (isRunner.value) {
    run();
    return;
  }
  active.value = !active.value;
  animationID.value++;
}
function setDuration(event: Event) {
  setToken('--duration-enter', (event.target as HTMLInputElement).value + 'ms');
}
</script>

<template>
  <MotionLoopRig v-if="criterion === 'reduced-motion'" :policy="side === 'before' ? 'today' : side === 'after' ? 'degrade' : 'delete'" />
  <VStack v-else :gap="2" :style="styles" class="rubric-rig" :data-side="side" :data-active="active">
    <template v-if="criterion === 'frequency'">
      <label v-for="item in ['Include status', 'Include comments', 'Include resolved']" :key="item" class="rubric-rig__check">
        <input type="checkbox" /><span aria-hidden="true">
          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="m3 8 3 3 7-7" pathLength="1" /></svg>
        </span>{{ item }}
      </label>
    </template>
    <template v-else-if="criterion === 'compositor'">
      <div class="rubric-rig__outline" :style="{'--rubric-selected': selected}">
        <span aria-hidden="true" />
        <button v-for="(item, index) in ['Overview', 'Properties', 'Examples']" :key="item" type="button"
          :aria-current="selected === index ? 'true' : undefined" @click="selected = index">{{ item }}</button>
      </div>
    </template>
    <template v-else-if="criterion === 'presence' || criterion === 'origin'">
      <div class="rubric-rig__portal" @pointerenter="hovering = true" @pointerleave="hovering = false"
        @focusin="hovering = true" @focusout="hovering = false" :data-layer-open="hovering || active" :data-kind="criterion">
        <Button :label="criterion === 'presence' ? 'Hover me' : 'Open'" variant="secondary" :on-click="play" />
        <span class="rubric-rig__layer">{{ criterion === 'presence' ? side === 'before' ? 'No exit at all' : 'Exits on --duration-exit' : 'Trigger-anchored surface' }}</span>
      </div>
    </template>
    <template v-else-if="criterion === 'library'">
      <button class="rubric-rig__press" type="button">Press me</button>
    </template>
    <template v-else>
      <Button :label="criterion === 'interruptible' ? 'Retarget' : 'Play'" variant="secondary" :on-click="play" />
      <div class="rubric-rig__track" :data-restart="criterion === 'interruptible' && side === 'before'">
        <span v-if="isRunner" ref="runner" />
        <span v-else :key="criterion === 'interruptible' && side === 'before' ? animationID + ':' + replayNonce : replayNonce" />
      </div>
      <template v-if="criterion === 'budget'">
        <label>--duration-enter <input type="range" min="0" max="900" :value="budget" @input="setDuration" /></label>
        <meter min="0" max="600" optimum="200" low="300" high="500" :value="Math.min(budget, 600)" aria-label="Duration budget" />
        <Text type="supporting" color="secondary">{{ budget > 500 ? 'Outside every interface budget' : budget > 300 ? 'Overlays only above 300ms' : 'Inside the interface budget' }}</Text>
      </template>
    </template>
  </VStack>
</template>

<style scoped>
.rubric-rig { min-width: 0; }
.rubric-rig__check { display: flex; position: relative; align-items: center; gap: 8px; }
.rubric-rig__check input { position: absolute; inset-inline-start: 0; opacity: 0; }
.rubric-rig__check span { display: grid; place-items: center; inline-size: 18px; block-size: 18px; border: 1px solid var(--color-border); border-radius: var(--radius-small); }
.rubric-rig__check input:focus-visible + span { outline: 2px solid var(--color-accent); }
.rubric-rig__check input:checked + span { background: var(--color-accent); color: var(--color-text-on-accent); }
.rubric-rig__check input:not(:checked) + span svg { visibility: hidden; }
[data-side="before"] .rubric-rig__check input:checked + span path { stroke-dasharray: 1; animation: rubric-draw calc(var(--rubric-time) * var(--rubric-travel)) var(--rubric-ease) both; }
@keyframes rubric-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
.rubric-rig__outline { position: relative; display: grid; }
.rubric-rig__outline button { color: inherit; text-align: start; border: 0; background: transparent; padding: 0 8px; block-size: 28px; }
.rubric-rig__outline span { position: absolute; inset-inline-start: 0; top: 0; block-size: 28px; inline-size: 2px; background: var(--color-accent); transform: translateY(calc(var(--rubric-selected) * 28px)); transition: transform calc(var(--rubric-time) * var(--rubric-travel)) var(--rubric-ease); }
[data-side="before"] .rubric-rig__outline span { top: calc(var(--rubric-selected) * 28px); block-size: calc(24px + 2px * var(--rubric-selected)); transform: none; transition: top calc(var(--rubric-time) * var(--rubric-travel)) var(--rubric-ease), block-size calc(var(--rubric-time) * var(--rubric-travel)) var(--rubric-ease); }
.rubric-rig__portal { position: relative; min-height: 82px; }
.rubric-rig__layer { position: absolute; inset-block-start: 36px; inset-inline-start: 0; padding: 8px; opacity: 0; pointer-events: none; background: var(--color-background-popover); border: 1px solid var(--color-border); border-radius: var(--radius-container); transform: translateY(calc(-6px * var(--rubric-travel))) scale(calc(1 - .06 * var(--rubric-travel))); transform-origin: top left; transition: opacity var(--rubric-time) var(--ease-exit), transform calc(var(--rubric-time) * var(--rubric-travel)) var(--ease-exit); }
[data-side="before"] [data-kind="presence"] .rubric-rig__layer { transition: none; }
[data-side="before"] [data-kind="origin"] .rubric-rig__layer { transform-origin: center; transform: scale(calc(1 - var(--rubric-travel))); }
[data-side="other"] [data-kind="origin"] .rubric-rig__layer { transform-origin: center; }
[data-layer-open="true"] .rubric-rig__layer { opacity: 1; transform: none !important; transition: opacity var(--rubric-time) var(--ease-entry), transform calc(var(--rubric-time) * var(--rubric-travel)) var(--ease-entry) !important; }
.rubric-rig__press { padding: 6px 12px; border: 1px solid var(--color-border); border-radius: var(--radius-container); background: var(--color-background-surface); color: inherit; transition: scale calc(var(--rubric-time) * var(--rubric-travel)) var(--rubric-ease); }
.rubric-rig__press:active { scale: calc(1 - .04 * var(--rubric-travel)); }
[data-side="before"] .rubric-rig__press { scale: 1; transition-property: transform; }
[data-side="before"] .rubric-rig__press:active { transform: scale(calc(1 - .04 * var(--rubric-travel))); }
.rubric-rig__track { display: flex; align-items: center; block-size: 18px; max-width: 180px; background: var(--color-background-wash); border-radius: 12px; }
.rubric-rig__track span { inline-size: 12px; block-size: 12px; margin-inline: 3px; border-radius: 50%; background: var(--color-accent); transition: transform calc(var(--rubric-time) * var(--rubric-travel)) var(--rubric-ease); }
[data-active="true"] .rubric-rig__track span { transform: translateX(calc(140px * var(--rubric-travel))); }
[data-active="true"] [data-restart="true"] span { animation: rubric-run calc(var(--rubric-time) * var(--rubric-travel)) var(--rubric-ease) both; }
@keyframes rubric-run { from { transform: none; } to { transform: translateX(calc(140px * var(--rubric-travel))); } }
</style>
