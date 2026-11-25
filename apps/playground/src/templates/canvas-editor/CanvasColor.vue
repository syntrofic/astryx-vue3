<script setup lang="ts">
import {computed, ref, watch} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Icon} from '@syntrofic/core/Icon';
import {Popover} from '@syntrofic/core/Popover';
import {Slider} from '@syntrofic/core/Slider';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {TextInput} from '@syntrofic/core/TextInput';
import {hexToHsv, hsvToHex, type Hsv} from './canvasData';
import {CloseIcon} from './canvasIcons';

const props = defineProps<{label: string; value?: string; placeholder?: string; isClearHidden?: boolean}>();
const emit = defineEmits<{change: [value: string]; clear: []}>();
const color = ref<Hsv>(hexToHsv(props.value ?? '#ffffff'));
const draft = ref(props.value ?? '#ffffff');
let lastEmitted: string | undefined;
watch(() => props.value, value => {
  if (value !== lastEmitted) resetPicker();
});
const hex = computed(() => hsvToHex(color.value));

function resetPicker(): void {
  draft.value = props.value ?? '#ffffff';
  color.value = hexToHsv(draft.value);
}

const clamp = (value: number) => Math.min(100, Math.max(0, value));
function setColor(patch: Partial<Hsv>): void {
  color.value = {...color.value, ...patch};
  lastEmitted = draft.value = hex.value;
  emit('change', hex.value);
}

function track(event: PointerEvent): void {
  const target = event.currentTarget as HTMLElement;
  const bounds = target.getBoundingClientRect();
  if (bounds.width === 0 || bounds.height === 0) return;
  if (event.type === 'pointerdown') target.setPointerCapture(event.pointerId);
  if (!target.hasPointerCapture(event.pointerId)) return;
  setColor({
    s: Math.round(clamp((event.clientX - bounds.left) / bounds.width * 100)),
    v: Math.round(clamp(100 - (event.clientY - bounds.top) / bounds.height * 100)),
  });
}

function onKey(event: KeyboardEvent): void {
  const amount = 2;
  const directions: Record<string, [number, number]> = {
    ArrowUp: [0, amount],
    ArrowDown: [0, -amount],
    ArrowLeft: [-amount, 0],
    ArrowRight: [amount, 0],
  };
  const delta = directions[event.key];
  if (!delta) return;
  event.preventDefault();
  setColor({s: clamp(color.value.s + delta[0]), v: clamp(color.value.v + delta[1])});
}

function setHex(value: string): void {
  draft.value = value;
  const trimmed = value.trim();
  if (!/^#?[0-9a-f]{6}$/i.test(trimmed)) return;
  lastEmitted = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  color.value = hexToHsv(lastEmitted);
  emit('change', lastEmitted);
}
</script>

<template>
  <HStack :gap="1" v-align="center" class="canvas-color">
    <TextInput :label="label" is-label-hidden :placeholder="placeholder" size="sm"
      :value="value ?? ''" @change="next => emit('change', next)" />
    <Popover :label="label" placement="start" alignment="start" :width="248" :padding="3"
      @update:open="open => { if (open) resetPicker() }">
      <button type="button" class="canvas-color__swatch"
        :aria-label="`${label}${value ? `, ${value}` : ', not set'}`"
        :style="value ? {background: value} : undefined" />
      <template #content>
        <VStack :gap="3">
          <div
            dir="ltr"
            class="canvas-color__plane"
            :style="{backgroundColor: `hsl(${color.h} 100% 50%)`}"
            role="slider"
            tabindex="0"
            aria-label="Saturation and brightness"
            :aria-valuetext="`${color.s}% saturation, ${color.v}% brightness`"
            :aria-valuenow="color.s"
            :aria-valuemin="0"
            :aria-valuemax="100"
            @pointerdown="track"
            @pointermove="track"
            @keydown="onKey">
            <span
              aria-hidden="true"
              class="canvas-color__cursor"
              :style="{left: `${color.s}%`, top: `${100 - color.v}%`, background: hex}" />
          </div>
          <Slider class="canvas-color__hue" label="Hue" is-label-hidden :min="0" :max="360" :value="color.h" value-display="none"
            @change="value => { if (typeof value === 'number') setColor({h: value}) }" />
          <TextInput label="Hex" is-label-hidden :value="draft" size="sm" @change="setHex" />
          <slot />
        </VStack>
      </template>
    </Popover>
    <Button v-if="!isClearHidden" :label="`Clear ${label.toLowerCase()}`" tooltip="Clear"
      size="sm" variant="ghost" is-icon-only :is-disabled="value === undefined" @click="emit('clear')">
      <template #icon><Icon :icon="CloseIcon" size="sm" /></template>
    </Button>
  </HStack>
</template>

<style scoped>
.canvas-color > :first-child {
  min-inline-size: 0;
  flex: 1;
}

.canvas-color__swatch {
  inline-size: var(--spacing-7);
  block-size: var(--spacing-7);
  flex-shrink: 0;
  padding: 0;
  border: 1px solid var(--color-border-emphasized);
  border-radius: var(--radius-element);
  background: linear-gradient(45deg, transparent 45%, var(--color-border-emphasized) 45% 55%, transparent 55%);
  cursor: pointer;
}

.canvas-color__plane {
  position: relative;
  block-size: 160px;
  border-radius: var(--radius-inner);
  background-image: linear-gradient(to top, black, transparent), linear-gradient(to right, white, transparent);
  cursor: crosshair;
  touch-action: none;
}

.canvas-color__cursor {
  position: absolute;
  inline-size: var(--spacing-3);
  block-size: var(--spacing-3);
  border: 2px solid white;
  border-radius: var(--radius-full);
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.35);
  transform: translate(-50%, -50%);
  pointer-events: none;
}

.canvas-color__hue :deep(.astryx-slider-track) {
  background-image: linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00);
}
</style>
