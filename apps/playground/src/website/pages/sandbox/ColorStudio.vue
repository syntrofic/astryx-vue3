<script setup lang="ts">
// Adapted from Astryx Sandbox 0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, onBeforeUnmount, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {IconButton} from '@syntrofic/core/IconButton';
import {NumberInput} from '@syntrofic/core/NumberInput';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {Selector} from '@syntrofic/core/Selector';
import {Slider} from '@syntrofic/core/Slider';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {
  DEFAULT_OKLCH_CHROMA, DEFAULT_OKLCH_HUE, THEME_ROLES, generateExportCode, hctToHex,
  hexToOklch, oklchClampedHex, parseColorInput, toneToOklabL,
  type PaletteColor, type ThemeOptions, type ThemeRole,
} from './colorStudioMath';

type CustomColor = Pick<PaletteColor, 'id' | 'name' | 'hex'>;
type GrayTone = ThemeOptions['warmth'];

const defaultChannels = [
  ['accent', 'Accent'], ['gray', 'Gray'], ['red', 'Red'], ['orange', 'Orange'],
  ['yellow', 'Yellow'], ['green', 'Green'], ['teal', 'Teal'], ['cyan', 'Cyan'],
  ['blue', 'Blue'], ['purple', 'Purple'], ['pink', 'Pink'],
] as const;
const grayPresets: Record<GrayTone, {H: number; C: number}> = {
  warm: {H: 60, C: 0.012}, neutral: {H: 0, C: 0.003}, cool: {H: 260, C: 0.012},
};
const roleOptions = [{value: '', label: 'None'}, ...THEME_ROLES];
let nextId = 2;
const palette = ref<PaletteColor[]>([{id: '1', name: 'Blue', hex: '#0064E0', role: 'accent'}]);
const customChannels = ref<CustomColor[]>([]);
const stepCount = ref(21);
const vibrancy = ref(1);
const grayTone = ref<GrayTone>('neutral');
const copyStatus = ref<'Copied!' | 'Clipboard unavailable' | ''>('');
let copyTimeout: ReturnType<typeof setTimeout> | undefined;
let copyRequest = 0;

const steps = computed(() => Array.from({length: stepCount.value}, (_, i) => {
  const tone = Math.round(i / (stepCount.value - 1) * 100);
  return {tone, lightness: toneToOklabL(tone)};
}));
const assignedRoles = computed(() => new Map(
  palette.value.flatMap(color => color.role ? [[color.role, color] as const] : []),
));
const rows = computed(() => {
  const buildRamp = (key: string, name: string, H: number, C: number, assigned: boolean, description?: string) => ({
    key, name, H, assigned, description,
    tones: steps.value.map(({tone, lightness}) => ({
      tone, hex: oklchClampedHex(lightness, C * vibrancy.value, H),
    })),
  });
  return [
    ...defaultChannels.map(([role, name]) => {
      const assigned = assignedRoles.value.get(role);
      const color = assigned ? hexToOklch(assigned.hex) : undefined;
      const {H, C} = role === 'gray'
        ? (color ? {H: color.H, C: Math.min(color.C, 0.02)} : grayPresets[grayTone.value])
        : color ?? {H: DEFAULT_OKLCH_HUE[role] ?? 0, C: DEFAULT_OKLCH_CHROMA[role] ?? 0.13};
      return buildRamp(role, name, H, C, !!assigned, assigned ? `${name} ← ${assigned.name}` : `${name} (default)`);
    }),
    ...customChannels.value.map(color => {
      const {H, C} = hexToOklch(color.hex);
      return buildRamp(color.id, color.name, H, C, true);
    }),
  ];
});

function availableRoles(color: PaletteColor) {
  return roleOptions.map(({value, label}) => ({
    value, label, disabled: !!value && value !== color.role && assignedRoles.value.has(value as ThemeRole),
  }));
}
function addColor(): void {
  const hue = Math.random() * 360;
  const chroma = 30 + Math.random() * 50;
  palette.value.push({id: String(nextId), name: `Color ${nextId}`, hex: hctToHex({hue, chroma, tone: 50})});
  nextId++;
}
function addCustomColor(): void {
  customChannels.value.push({id: String(nextId++), name: `Custom ${customChannels.value.length + 1}`,
    hex: oklchClampedHex(0.5, 0.12, Math.random() * 360)});
}
function changeHex(color: CustomColor, input: string): void {
  const hex = parseColorInput(input);
  if (hex) color.hex = hex;
}
function changeRole(color: PaletteColor, value: string | null): void {
  if (!value) {
    color.role = undefined;
  } else if (THEME_ROLES.some(role => role.value === value) && !assignedRoles.value.has(value as ThemeRole)) {
    color.role = value as ThemeRole;
  }
}
function changeStepCount(value: number | null): void {
  if (value !== null && Number.isFinite(value)) stepCount.value = Math.max(2, Math.min(41, Math.round(value)));
}
function changeGrayTone(value: string): void {
  if (value === 'warm' || value === 'neutral' || value === 'cool') grayTone.value = value;
}
async function copyTheme(): Promise<void> {
  const request = ++copyRequest;
  clearTimeout(copyTimeout);
  const code = generateExportCode(palette.value, {
    warmth: grayTone.value, surfaceStyle: 'tinted', exactAccent: true, vibrancy: vibrancy.value, radiusMultiplier: 1,
  });
  let status: typeof copyStatus.value;
  try {
    await navigator.clipboard.writeText(code);
    status = 'Copied!';
  } catch {
    status = 'Clipboard unavailable';
  }
  if (request !== copyRequest) return;
  copyStatus.value = status;
  copyTimeout = setTimeout(() => { copyStatus.value = ''; }, 2000);
}
onBeforeUnmount(() => {
  copyRequest++;
  clearTimeout(copyTimeout);
});
</script>

<template>
  <div class="color-studio">
    <aside class="color-studio__sidebar" aria-label="Color Studio settings">
      <div class="color-studio__panel">
        <div class="color-studio__header">
          <Heading :level="4">Color Studio</Heading>
          <Button :label="copyStatus === 'Copied!' ? copyStatus : 'Export'" variant="ghost" size="sm" :on-click="copyTheme" />
        </div>
        <div class="color-studio__controls">
          <VStack :gap="5">
            <Text v-if="copyStatus === 'Clipboard unavailable'" type="supporting" role="status">{{ copyStatus }}</Text>
            <HStack v-align="center" h-align="between">
              <Text type="supporting" color="secondary">Steps</Text>
              <NumberInput label="Steps" is-label-hidden :value="stepCount" :min="2" :max="41" :step="1" size="sm"
                :on-change="changeStepCount" />
            </HStack>
            <HStack v-align="center" h-align="between" :gap="3">
              <Text type="supporting" color="secondary" class="color-studio__fixed">Vibrancy</Text>
              <div class="color-studio__grow">
                <Slider label="Vibrancy" is-label-hidden :min="50" :max="200" :step="10" :value="vibrancy * 100"
                  :format-value="value => `${Math.round(value)}%`"
                  @change="value => { if (typeof value === 'number') vibrancy = value / 100; }" />
              </div>
            </HStack>
            <HStack v-align="center" h-align="between">
              <Text type="supporting" color="secondary">Gray</Text>
              <SegmentedControl label="Gray tone" :value="grayTone" :on-change="changeGrayTone" size="sm">
                <SegmentedControlItem value="warm" label="Warm" />
                <SegmentedControlItem value="neutral" label="Neutral" />
                <SegmentedControlItem value="cool" label="Cool" />
              </SegmentedControl>
            </HStack>
            <VStack :gap="2">
              <HStack v-align="center" h-align="between">
                <Text type="label" weight="semibold">Brand Colors</Text>
                <IconButton label="Add color" variant="ghost" size="sm" :icon="null" :on-click="addColor">
                  <template #icon><span class="color-studio__add" aria-hidden="true">+</span></template>
                </IconButton>
              </HStack>
              <HStack v-for="color in palette" :key="color.id" v-align="center" :gap="2" class="color-studio__brand-color">
                <div class="color-studio__swatch" :style="{background: color.hex}">
                  <input type="color" :aria-label="`${color.name} color`" :value="color.hex"
                    @change="event => changeHex(color, (event.target as HTMLInputElement).value)" />
                </div>
                <div class="color-studio__grow">
                  <TextInput label="Hex" is-label-hidden :value="color.hex" size="sm" @change="changeHex(color, $event)" />
                </div>
                <Selector label="Role" is-label-hidden :options="availableRoles(color)" :value="color.role ?? ''"
                  size="sm" @change="changeRole(color, $event)" />
                <IconButton v-if="palette.length > 1" label="Remove" variant="ghost" size="sm" :icon="null"
                  :on-click="() => { palette = palette.filter(entry => entry.id !== color.id); }">
                  <template #icon><span class="color-studio__remove" aria-hidden="true">✕</span></template>
                </IconButton>
              </HStack>
            </VStack>
            <VStack :gap="2">
              <HStack v-align="center" h-align="between">
                <Text type="label" weight="semibold">Color Sets</Text>
                <IconButton label="Add custom color" variant="ghost" size="sm" :icon="null" :on-click="addCustomColor">
                  <template #icon><span class="color-studio__add" aria-hidden="true">+</span></template>
                </IconButton>
              </HStack>
              <Text v-if="!customChannels.length" type="supporting" color="secondary">Add colors to generate extra ramps</Text>
              <HStack v-for="color in customChannels" :key="color.id" v-align="center" :gap="2" class="color-studio__custom-color">
                <div class="color-studio__swatch" :style="{background: color.hex}">
                  <input type="color" :aria-label="`${color.name} color`" :value="color.hex"
                    @change="event => changeHex(color, (event.target as HTMLInputElement).value)" />
                </div>
                <div class="color-studio__grow">
                  <TextInput label="Name" is-label-hidden v-model:value="color.name" size="sm" />
                </div>
                <IconButton label="Remove" variant="ghost" size="sm" :icon="null"
                  :on-click="() => { customChannels = customChannels.filter(entry => entry.id !== color.id); }">
                  <template #icon><span class="color-studio__remove" aria-hidden="true">✕</span></template>
                </IconButton>
              </HStack>
            </VStack>
          </VStack>
        </div>
      </div>
    </aside>

    <section class="color-studio__ramps">
      <h2>Tonal Palettes</h2>
      <p>OKLCH tonal ramps: {{ steps.length }} steps per channel.{{ vibrancy === 1 ? '' : ` Vibrancy: ${vibrancy.toFixed(1)}x.` }}</p>
      <div class="color-studio__ramp color-studio__ramp--scale" aria-hidden="true">
        <span class="color-studio__name" />
        <div class="color-studio__strip"><span v-for="{tone} in steps" :key="tone">{{ tone }}</span></div>
        <span class="color-studio__hue" />
      </div>
      <div v-for="ramp in rows" :key="ramp.key" class="color-studio__ramp">
        <span class="color-studio__name" :class="{'color-studio__name--assigned': ramp.assigned}" :title="ramp.description">{{ ramp.name }}</span>
        <div class="color-studio__strip">
          <div v-for="{tone, hex} in ramp.tones" :key="tone" class="color-studio__cell"
            :style="{background: hex}" :title="`${ramp.name} T${tone}`" />
        </div>
        <span class="color-studio__hue">H:{{ ramp.H.toFixed(0) }}</span>
      </div>
    </section>
  </div>
</template>

<style scoped>
.color-studio {
  --studio-mono: 'JetBrains Mono', 'SF Mono', Menlo, monospace;
  display: flex;
  block-size: 100vh;
  overflow: hidden;
  background: var(--color-background-surface, #fff);
}
.color-studio__sidebar { display: flex; flex: 0 0 320px; flex-direction: column; overflow: hidden; }
.color-studio__panel { display: flex; flex: 1; flex-direction: column; margin: 8px; overflow: hidden;
  background: var(--color-background-card, #fff); border: 1px solid var(--color-border, #e0e0e0); border-radius: 16px; }
.color-studio__header { display: flex; align-items: center; justify-content: space-between;
  padding: 14px 16px; border-block-end: 1px solid var(--color-border); }
.color-studio__controls { flex: 1; overflow: auto; padding: 16px; }
.color-studio__grow { flex: 1; min-inline-size: 0; }
.color-studio__fixed { flex-shrink: 0; }
.color-studio__brand-color { padding-block: 6px; }
.color-studio__custom-color { padding-block: 4px; }
.color-studio__swatch { flex: none; position: relative; inline-size: 28px; block-size: 28px;
  overflow: hidden; border: 1px solid rgb(0 0 0 / 8%); border-radius: 4px; }
.color-studio__swatch:focus-within { outline: 2px solid var(--color-accent); outline-offset: 2px; }
.color-studio__swatch input { position: absolute; inset: -8px; inline-size: calc(100% + 16px);
  block-size: calc(100% + 16px); border: 0; cursor: pointer; opacity: 0; }
.color-studio__add { font-size: 16px; line-height: 1; }
.color-studio__remove { font-size: 14px; line-height: 1; }
.color-studio__ramps { flex: 1; min-inline-size: 0; overflow: auto; padding: 24px; }
.color-studio__ramps h2 { color: #1a1a1a; font-size: 16px; font-weight: 700; margin: 0 0 4px; }
.color-studio__ramps p { color: #888; font-size: 11px; margin: 0 0 12px; }
.color-studio__ramp { display: flex; align-items: center; gap: 6px; margin-block-end: 3px; min-inline-size: 290px; }
.color-studio__ramp--scale { margin-block-end: 6px; }
.color-studio__name { flex: 0 0 70px; overflow: hidden; text-overflow: ellipsis;
  white-space: nowrap; font: 9px var(--studio-mono); color: #888; }
.color-studio__name--assigned { color: #4f46e5; font-weight: 600; }
.color-studio__strip { display: flex; flex: 1; overflow: hidden; border: 1px solid rgb(0 0 0 / 8%); }
.color-studio__strip > * { flex: 1; }
.color-studio__strip span { text-align: center; color: #aaa; font: 8px var(--studio-mono); }
.color-studio__cell { block-size: 28px; }
.color-studio__hue { flex: 0 0 55px; text-align: end; color: #52525b; font: 8px var(--studio-mono); }
@media (max-width: 680px) {
  .color-studio { flex-direction: column; block-size: auto; }
  .color-studio__sidebar { flex-basis: auto; }
}
</style>
