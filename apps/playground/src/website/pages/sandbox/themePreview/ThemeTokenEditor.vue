<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, h, ref, useTemplateRef, watch} from 'vue';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Tab, TabList} from '@syntrofic/core/TabList';
import {Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {TONE_STEPS, type Mode, type RampSeed, type ToneStep} from './colorMath';
import {
  buildCustomOverride, buildModeOverride, composeAlphaHex, formatHexWithAlpha, isValidHex,
  normalizeHex, parseHexWithAlpha, resolveOverrideHex, type ModeOverride,
} from './themeOverrides';

const props = defineProps<{
  token: string; mode: Mode; activeHex: string; activeAlpha: number;
  initialTab: 'custom' | 'palette'; rampSeeds: RampSeed[];
  initialRamp?: string; initialTone?: ToneStep;
}>();
const emit = defineEmits<{choose: [override: ModeOverride]}>();
const tab = ref<string>(props.initialTab);
const rampName = ref(props.initialRamp ?? props.rampSeeds[0]?.name ?? '');
const tone = ref<ToneStep>(props.initialTone ?? 50);
const custom = ref(formatHexWithAlpha(props.activeHex, props.activeAlpha));
const customOpacity = ref(Math.round(props.activeAlpha * 100));
const paletteOpacity = ref(customOpacity.value);
const activeOpacity = computed(() => tab.value === 'palette' ? paletteOpacity.value : customOpacity.value);
const opacityDraft = ref(String(activeOpacity.value));
watch(activeOpacity, next => { opacityDraft.value = String(next); });
const nativeColor = useTemplateRef<HTMLInputElement>('nativeColor');
const seed = computed(() => props.rampSeeds.find(candidate => candidate.name === rampName.value));
const customParsed = computed(() => isValidHex(custom.value) ? parseHexWithAlpha(custom.value) :
  {hex: props.activeHex, alpha: customOpacity.value / 100});
const previewColor = computed(() => tab.value === 'palette' && seed.value
  ? composeAlphaHex(resolveOverrideHex(seed.value, tone.value, props.mode), paletteOpacity.value / 100)
  : composeAlphaHex(customParsed.value.hex, customParsed.value.alpha));

function choosePalette() {
  if (seed.value) emit('choose', buildModeOverride(seed.value, tone.value, props.mode, paletteOpacity.value / 100));
}

function setCustom(value: string) {
  custom.value = value;
  if (isValidHex(value)) customOpacity.value = Math.round(parseHexWithAlpha(value).alpha * 100);
}

function chooseCustom() {
  if (!isValidHex(custom.value)) {
    custom.value = formatHexWithAlpha(props.activeHex, customOpacity.value / 100);
    return;
  }
  emit('choose', buildCustomOverride(formatHexWithAlpha(customParsed.value.hex, customOpacity.value / 100)));
}

function openColor() {
  const element = nativeColor.value;
  if (!element) return;
  if (element.showPicker) element.showPicker();
  else element.click();
}

const picker = computed(() => h('button', {
  type: 'button',
  class: 'theme-token-editor__picker',
  style: {background: previewColor.value},
  'aria-label': `Open color picker for ${props.token} (${props.mode})`,
  'aria-haspopup': 'dialog',
  onClick(event: MouseEvent) {
    event.stopPropagation();
    openColor();
  },
}));

function commitOpacity() {
  const number = Number(opacityDraft.value.replace(/%$/, '').trim());
  if (!Number.isFinite(number)) {
    opacityDraft.value = String(activeOpacity.value);
    return;
  }
  const next = Math.max(0, Math.min(100, Math.round(number)));
  opacityDraft.value = String(next);
  if (next === activeOpacity.value) return;
  if (tab.value === 'palette') {
    paletteOpacity.value = next;
    choosePalette();
  } else {
    customOpacity.value = next;
    if (isValidHex(custom.value)) {
      custom.value = formatHexWithAlpha(customParsed.value.hex, next / 100);
      chooseCustom();
    }
  }
}
</script>

<template>
  <VStack :gap="3" class="theme-token-editor">
    <TabList :value="tab" :on-change="value => tab = value" layout="fill" size="sm" has-divider>
      <Tab value="custom" label="Custom" /><Tab value="palette" label="Palette" />
    </TabList>
    <div class="theme-token-editor__preview" :style="{background: previewColor}" :aria-label="`Preview: ${previewColor}`" />
    <VStack :gap="2">
      <HStack v-if="tab === 'custom'" :gap="2" v-align="center">
        <Text type="supporting" color="secondary" class="theme-token-editor__label">Hex</Text>
        <div class="theme-token-editor__input">
          <TextInput :label="`Hex value for ${token} (${mode})`" is-label-hidden size="sm" :value="custom"
            :on-change="setCustom" :on-enter="chooseCustom" :start-icon="picker" placeholder="#000000 100%" />
          <input ref="nativeColor" class="theme-token-editor__native" type="color" :value="normalizeHex(customParsed.hex)"
            tabindex="-1" aria-hidden="true"
            @change="event => {
              custom = formatHexWithAlpha((event.target as HTMLInputElement).value, customOpacity / 100);
              chooseCustom();
            }" />
        </div>
      </HStack>
      <template v-else>
        <HStack :gap="2" v-align="center">
          <Text type="supporting" color="secondary" class="theme-token-editor__label">Ramp</Text>
          <select v-model="rampName" :aria-label="`Ramp for ${token} (${mode})`" @change="choosePalette">
            <option v-for="candidate in rampSeeds" :key="candidate.name" :value="candidate.name">{{ candidate.name }}</option>
          </select>
        </HStack>
        <HStack :gap="2" v-align="center">
          <Text type="supporting" color="secondary" class="theme-token-editor__label">Tone</Text>
          <select v-model="tone" :aria-label="`Tone for ${token} (${mode})`" @change="choosePalette">
            <option v-for="stop in TONE_STEPS" :key="stop" :value="stop">T{{ stop }}</option>
          </select>
        </HStack>
      </template>
      <HStack :gap="2" v-align="center">
        <Text type="supporting" color="secondary" class="theme-token-editor__label">Opacity</Text>
        <div class="theme-token-editor__input">
          <input :value="opacityDraft" type="number" min="0" max="100" step="1" class="theme-token-editor__opacity"
            :aria-label="`Opacity for ${token} (${mode})`" @input="opacityDraft = ($event.target as HTMLInputElement).value"
            @blur="commitOpacity" @keydown.enter.prevent="commitOpacity" />
          <span aria-hidden="true" class="theme-token-editor__percent">%</span>
        </div>
      </HStack>
    </VStack>
  </VStack>
</template>

<style scoped>
.theme-token-editor { padding: 4px; min-width: 0; }
.theme-token-editor__preview { width: 100%; height: 48px; border: 1px solid var(--color-border-emphasized); border-radius: 8px; }
.theme-token-editor__label { min-width: 48px; }
.theme-token-editor__input { flex: 1; position: relative; }
.theme-token-editor :deep(.theme-token-editor__picker) { display: inline-block; width: 18px; height: 18px; border-radius: 4px; border: 1px solid var(--color-border-emphasized); cursor: pointer; }
.theme-token-editor__native { position: absolute; inset: 0; width: 0; height: 0; opacity: 0; pointer-events: none; }
.theme-token-editor select,
.theme-token-editor__opacity {
  flex: 1;
  width: 100%;
  padding: 4px 6px;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  color: var(--color-text-primary);
  background: var(--color-background-body);
  font: 11px var(--font-family-code);
}
.theme-token-editor__opacity { padding-inline-end: 22px; }
.theme-token-editor__percent { position: absolute; inset-inline-end: 8px; top: 50%; transform: translateY(-50%); font-size: 11px; color: var(--color-text-secondary); pointer-events: none; }
</style>
