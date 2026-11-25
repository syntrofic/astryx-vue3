<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, ref} from 'vue';
import {Icon} from '@syntrofic/core/Icon';
import {NumberInput} from '@syntrofic/core/NumberInput';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {Selector} from '@syntrofic/core/Selector';
import {Slider} from '@syntrofic/core/Slider';
import {Switch} from '@syntrofic/core/Switch';
import {Heading, Text} from '@syntrofic/core/Text';
import {viewportIcons as icons} from './mobileSpacingIcons';
import MobileSpacingProduct from './MobileSpacingProduct.vue';
import MobileSpacingTokens from './MobileSpacingTokens.vue';
import {
  VIEW_OPTIONS, VIEWPORTS, SPACING_PRESETS, INTENSITY_MIN, INTENSITY_MAX, INTENSITY_STEP, INTENSITY_MARKS,
  getIntensityLabel, getIntensityMultiplier, getIntensityRateLabel,
  type ViewMode, type Viewport, type Behavior, type MobileIntensity, type MobileTokenOverridesByBase, type SemanticTokenId,
} from './mobileSpacingData';

const mode = ref<ViewMode>('preview');
const viewport = ref<Viewport>('mobile');
const behavior = ref<Behavior>('proposal');
const intensity = ref<MobileIntensity>('recommended');
const spacingBase = ref(4);
const overrides = ref<MobileTokenOverridesByBase>({});
const activeOverrides = computed(() => overrides.value[spacingBase.value] ?? {});
const multiplier = computed(() => getIntensityMultiplier(spacingBase.value, intensity.value));
const preset = computed(() => SPACING_PRESETS.some(option => option.value === spacingBase.value) ? String(spacingBase.value) : '');
const devices = ['desktop', 'tablet', 'mobile'] as const;

function changeMode(value: string | null): void {
  if (value === 'preview' || value === 'tokens') mode.value = value;
}
function changeViewport(value: string): void {
  if (value === 'desktop' || value === 'tablet' || value === 'mobile') viewport.value = value;
}
function changeBase(value: number | null): void {
  if (value !== null) spacingBase.value = Math.max(0, Math.min(16, value));
}
function override(id: SemanticTokenId, value: number): void {
  overrides.value = {...overrides.value, [spacingBase.value]: {...activeOverrides.value, [id]: value}};
}
function resetOverrides(): void {
  const next = {...overrides.value};
  delete next[spacingBase.value];
  overrides.value = next;
}
</script>

<template>
  <div class="mobile-spacing">
    <div class="mobile-spacing__toolbar">
      <div class="mobile-spacing__toolbar-row">
        <div class="mobile-spacing__group">
          <Heading :level="1">Mobile spacing</Heading>
          <Selector label="View" is-label-hidden size="sm" :width="180" :options="VIEW_OPTIONS" :value="mode" @update:value="changeMode" />
          <SegmentedControl label="Viewport" size="sm" :value="viewport" :on-change="changeViewport">
            <SegmentedControlItem v-for="device in devices" :key="device" :value="device" :label="VIEWPORTS[device].label" is-label-hidden>
              <template #icon><Icon :icon="icons[device]" size="sm" /></template>
            </SegmentedControlItem>
          </SegmentedControl>
          <div class="mobile-spacing__divider" aria-hidden="true" />
          <div class="mobile-spacing__spacing-control">
            <SegmentedControl label="Source spacing preset" size="sm" :value="preset" :on-change="value => changeBase(Number(value))">
              <SegmentedControlItem v-for="item in SPACING_PRESETS" :key="item.value" :label="item.label" :value="String(item.value)" />
            </SegmentedControl>
            <NumberInput label="Custom spacing base" is-label-hidden :value="spacingBase" :min="0" :max="16" :step="2"
              units="px" size="sm" :width="96" :is-wheel-enabled="false" :on-change="changeBase" />
          </div>
        </div>
        <div v-if="viewport === 'mobile'" class="mobile-spacing__group">
          <div class="mobile-spacing__divider" aria-hidden="true" />
          <Switch label="Mobile proposal" :value="behavior === 'proposal'"
            :on-change="checked => { behavior = checked ? 'proposal' : 'current'; }" />
          <div v-if="behavior === 'proposal'" class="mobile-spacing__intensity">
            <div class="mobile-spacing__slider">
              <Slider label="Mobile spacing intensity" is-label-hidden :value="multiplier"
                :min="INTENSITY_MIN" :max="INTENSITY_MAX" :step="INTENSITY_STEP" :marks="INTENSITY_MARKS"
                value-display="none" :format-value="getIntensityLabel"
                @update:value="value => { if (typeof value === 'number') intensity = value; }" />
            </div>
            <Text type="label" color="secondary">Intensity · {{ getIntensityRateLabel(spacingBase, multiplier) }}</Text>
          </div>
        </div>
      </div>
    </div>
    <div class="mobile-spacing__stage">
      <MobileSpacingProduct v-if="mode === 'preview'" :viewport="viewport" :spacing-base="spacingBase"
        :behavior="behavior" :intensity="intensity" :overrides="activeOverrides" />
      <MobileSpacingTokens v-else :spacing-base="spacingBase" :intensity="intensity" :overrides-by-base="overrides"
        @change="override" @reset="resetOverrides" />
    </div>
  </div>
</template>

<style scoped>
.mobile-spacing { display: grid; grid-template-rows: auto minmax(0, 1fr); height: 100dvh; overflow: hidden; background: var(--color-background-card); }
.mobile-spacing__toolbar { padding: var(--spacing-4); max-height: 45vh; overflow-y: auto; overscroll-behavior: contain;
  border-bottom: 1px solid var(--color-border); background: var(--color-background-card); }
.mobile-spacing__toolbar-row, .mobile-spacing__group, .mobile-spacing__spacing-control, .mobile-spacing__intensity {
  display: flex; flex-wrap: wrap; align-items: center; gap: var(--spacing-3);
}
.mobile-spacing__toolbar-row { gap: var(--spacing-5); }
.mobile-spacing__spacing-control { gap: var(--spacing-2); align-items: end; }
.mobile-spacing__intensity { gap: var(--spacing-2); }
.mobile-spacing__divider { width: 1px; min-height: 36px; align-self: stretch; background: var(--color-border); }
.mobile-spacing__slider { width: min(260px, 70vw); }
.mobile-spacing__stage {
  min-height: 0; padding: var(--spacing-6); overflow: auto; background-color: var(--color-background-card);
  background-image: linear-gradient(var(--color-border) 1px, transparent 1px), linear-gradient(90deg, var(--color-border) 1px, transparent 1px);
  background-size: 8px 8px;
}
@media (max-width: 640px) {
  .mobile-spacing__stage { padding: var(--spacing-3); }
  .mobile-spacing__divider { display: none; }
}
</style>
