<script setup lang="ts">
// Adapted from Astryx Sandbox 0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, onBeforeUnmount, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {IconButton} from '@syntrofic/core/IconButton';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {Selector} from '@syntrofic/core/Selector';
import {Slider} from '@syntrofic/core/Slider';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import PaletteFamilyEditor from './paletteGenerator/PaletteFamilyEditor.vue';
import PaletteGeneratorResults from './paletteGenerator/PaletteGeneratorResults.vue';
import PaletteThemeComparison from './paletteGenerator/PaletteThemeComparison.vue';
import PaletteThemeComparisonControls from './paletteGenerator/PaletteThemeComparisonControls.vue';
import {initialFamilies, makeFamily} from './paletteGenerator/editableFamilies';
import {
  COMPACT_11_STOPS, FULL_21_STOPS, generatePaletteSet, parseStopList, serializeGenerationResult,
  type ModeStrategy, type NeutralProfile, type PaletteAlgorithm, type PaletteFamilyRequest,
} from './paletteGenerator/generator';
import {THEME_REFERENCES} from './paletteGenerator/themeCorpus';

type LabView = 'generator' | 'themes';
type AlgorithmView = 'oklch' | 'hct' | 'compare';
type StopPreset = 'full-21' | 'compact-11' | 'custom';
const labView = ref<LabView>('generator');
const algorithmView = ref<AlgorithmView>('compare');
const vibrancy = ref(50);
const neutralProfile = ref<NeutralProfile>('neutral-v1');
const modeStrategy = ref<ModeStrategy>('light-and-dark');
const stopPreset = ref<StopPreset>('full-21');
const customStops = ref('0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100');
const families = ref(initialFamilies());
let nextFamilyId = families.value.length + 1;
const defaultTheme = THEME_REFERENCES[0]!;
const selectedThemeId = ref(defaultTheme.id);
const copyStatus = ref<'' | 'Copied' | 'Clipboard unavailable'>('');
let copyTimeout: ReturnType<typeof setTimeout> | undefined;
let copyRequest = 0;

const variantAlgorithms: Record<AlgorithmView, readonly PaletteAlgorithm[]> = {
  oklch: ['oklch-v1-experimental'], hct: ['hct-v1-experimental'], compare: ['oklch-v1-experimental', 'hct-v1-experimental'],
};
const neutralProfiles = [{value: 'neutral-v1', label: 'Neutral'}, {value: 'warm-v1', label: 'Warm'},
  {value: 'cool-v1', label: 'Cool / blue'}, {value: 'custom', label: 'Use neutral seed'}];
const strategyOptions = [{value: 'light-and-dark', label: 'Light + dark'}, {value: 'light-only', label: 'Light only'},
  {value: 'dark-only', label: 'Dark only'}];
const marks = [{value: 25, label: 'Muted'}, {value: 50, label: 'Balanced'}, {value: 75, label: 'Vibrant'}];
const vibrancyPreset = computed(() => vibrancy.value < 38 ? 'muted' : vibrancy.value > 62 ? 'vibrant' : 'balanced');

const stopResolution = computed(() => {
  try {
    switch (stopPreset.value) {
      case 'full-21': return {stops: [...FULL_21_STOPS], error: undefined};
      case 'compact-11': return {stops: [...COMPACT_11_STOPS], error: undefined};
      case 'custom': return {stops: parseStopList(customStops.value), error: undefined};
    }
  } catch (error) {
    return {stops: [...FULL_21_STOPS], error: error instanceof Error ? error.message : String(error)};
  }
});
const familyRequests = computed<PaletteFamilyRequest[]>(() => families.value.map(family => ({
  ...family,
  anchors: family.anchors.map(({mode, stop, color, policy, maxDeltaE}) => ({
    mode, stop, color, policy, maxDeltaE: policy === 'bounded' ? maxDeltaE : undefined,
  })),
})));
const results = computed(() => variantAlgorithms[algorithmView.value].map(algorithm => generatePaletteSet({
  algorithm, vibrancy: vibrancy.value, neutralProfile: neutralProfile.value, modeStrategy: modeStrategy.value,
  stops: stopResolution.value.stops, families: familyRequests.value,
})));

const selectedTheme = computed(() => THEME_REFERENCES.find(theme => theme.id === selectedThemeId.value) ?? defaultTheme);
const suggestedThemeVibrancy = computed(() => selectedTheme.value.suggestedVibrancy[algorithmView.value]);
const themeResults = computed(() => {
  const theme = selectedTheme.value;
  const themeStrategy = theme.modes.length === 1
    ? (theme.modes[0] === 'dark' ? 'dark-only' : 'light-only') : 'light-and-dark';
  return variantAlgorithms[algorithmView.value].map(algorithm => generatePaletteSet({
    algorithm, vibrancy: vibrancy.value, neutralProfile: 'custom', modeStrategy: themeStrategy,
    stops: [...FULL_21_STOPS], families: theme.families.map(({id, name, seed, kind}) => ({id, name, seed, kind, anchors: []})),
  }));
});

function changeLabView(value: string): void {
  if (value !== 'generator' && value !== 'themes') return;
  labView.value = value;
  if (value === 'themes') vibrancy.value = suggestedThemeVibrancy.value;
}
function changeAlgorithm(value: string): void {
  if (value !== 'oklch' && value !== 'hct' && value !== 'compare') return;
  algorithmView.value = value;
  if (labView.value === 'themes') vibrancy.value = suggestedThemeVibrancy.value;
}
function selectTheme(value: string): void {
  selectedThemeId.value = (THEME_REFERENCES.find(theme => theme.id === value) ?? defaultTheme).id;
  vibrancy.value = suggestedThemeVibrancy.value;
}
function addFamily(): void {
  const id = nextFamilyId++;
  families.value.push(makeFamily(`custom-${id}`, `Color ${families.value.length + 1}`, '#c44a70'));
}
async function copyResults(): Promise<void> {
  const request = ++copyRequest;
  clearTimeout(copyTimeout);
  const generated = labView.value === 'themes' ? themeResults.value : results.value;
  const serialized = generated.map(result => JSON.parse(serializeGenerationResult(result)));
  let status: typeof copyStatus.value;
  try {
    await navigator.clipboard.writeText(`${JSON.stringify(serialized, null, 2)}\n`);
    status = 'Copied';
  } catch {
    status = 'Clipboard unavailable';
  }
  if (request !== copyRequest) return;
  copyStatus.value = status;
  copyTimeout = setTimeout(() => { copyStatus.value = ''; }, 1600);
}
onBeforeUnmount(() => {
  copyRequest++;
  clearTimeout(copyTimeout);
});
</script>

<template>
  <div class="palette-generator">
    <aside class="palette-generator__sidebar" aria-label="Palette Generator settings">
      <div class="palette-generator__panel">
        <VStack :gap="2" class="palette-generator__header">
          <HStack v-align="center" h-align="between">
            <Heading :level="3">Palette Generator</Heading>
            <Button :label="copyStatus === 'Copied' ? copyStatus : 'Copy JSON'" variant="ghost" size="sm" :on-click="copyResults" />
          </HStack>
          <Text type="supporting" color="secondary">Experimental AST-008 decision tool. Outputs are candidates, not adopted theme colors.</Text>
          <Text v-if="copyStatus === 'Clipboard unavailable'" type="supporting" role="status">{{ copyStatus }}</Text>
          <SegmentedControl label="Lab view" :value="labView" :on-change="changeLabView" size="sm">
            <SegmentedControlItem value="generator" label="Generator" />
            <SegmentedControlItem value="themes" label="Themes" />
          </SegmentedControl>
        </VStack>
        <div class="palette-generator__controls">
          <VStack :gap="5">
            <VStack :gap="2">
              <Text type="label" weight="semibold">Algorithm</Text>
              <SegmentedControl label="Algorithm" :value="algorithmView" :on-change="changeAlgorithm" size="sm">
                <SegmentedControlItem value="oklch" label="OKLCH" />
                <SegmentedControlItem value="hct" label="HCT-like" />
                <SegmentedControlItem value="compare" label="Compare" />
              </SegmentedControl>
            </VStack>
            <VStack :gap="2">
              <Text type="label" weight="semibold">Vibrancy presets</Text>
              <SegmentedControl label="Vibrancy preset" :value="vibrancyPreset" size="sm"
                :on-change="value => { vibrancy = value === 'muted' ? 25 : value === 'vibrant' ? 75 : 50; }">
                <SegmentedControlItem value="muted" label="Muted" />
                <SegmentedControlItem value="balanced" label="Balanced" />
                <SegmentedControlItem value="vibrant" label="Vibrant" />
              </SegmentedControl>
              <Slider label="Vibrancy" description="Fine-tune perceptual color strength" :value="vibrancy" :min="0" :max="100"
                :step="1" :format-value="value => `${value}%`" value-display="text" :marks="marks"
                @change="value => { if (typeof value === 'number') vibrancy = value; }" />
            </VStack>
            <PaletteThemeComparisonControls v-if="labView === 'themes'" :selected-theme-id="selectedThemeId" :vibrancy="vibrancy"
              :suggested-vibrancy="suggestedThemeVibrancy" @theme-change="selectTheme" @vibrancy-change="vibrancy = $event" />
            <template v-else>
              <HStack v-align="center" h-align="between">
                <Text type="supporting" color="secondary" class="palette-generator__label">Neutral</Text>
                <Selector label="Neutral profile" is-label-hidden size="sm" :value="neutralProfile" :options="neutralProfiles"
                  @change="value => { if (value) neutralProfile = value as NeutralProfile; }" />
              </HStack>
              <HStack v-align="center" h-align="between">
                <Text type="supporting" color="secondary" class="palette-generator__label">Modes</Text>
                <Selector label="Mode strategy" is-label-hidden size="sm" :value="modeStrategy" :options="strategyOptions"
                  @change="value => { if (value) modeStrategy = value as ModeStrategy; }" />
              </HStack>
              <VStack :gap="2">
                <Text type="label" weight="semibold">Stops</Text>
                <SegmentedControl label="Stop layout" :value="stopPreset" :on-change="value => { stopPreset = value as StopPreset; }" size="sm">
                  <SegmentedControlItem value="full-21" label="21" />
                  <SegmentedControlItem value="compact-11" label="11" />
                  <SegmentedControlItem value="custom" label="Custom" />
                </SegmentedControl>
                <TextInput v-if="stopPreset === 'custom'" label="Custom stops" v-model:value="customStops"
                  description="Comma-separated values from 0 to 100" size="sm" />
                <Text v-if="stopResolution.error" type="supporting" class="palette-generator__error" role="status">
                  {{ stopResolution.error }} Showing 21-stop fallback.
                </Text>
              </VStack>
              <VStack :gap="3">
                <HStack v-align="center" h-align="between">
                  <Text type="label" weight="semibold">Color families</Text>
                  <IconButton label="Add family" variant="ghost" size="sm" :icon="null" :on-click="addFamily">
                    <template #icon><span class="palette-generator__add" aria-hidden="true">+</span></template>
                  </IconButton>
                </HStack>
                <PaletteFamilyEditor v-for="(family, index) in families" :key="family.id" :model-value="family" :stops="stopResolution.stops"
                  @update:model-value="value => { families[index] = value; }" @remove="families.splice(index, 1)" />
              </VStack>
            </template>
          </VStack>
        </div>
      </div>
    </aside>

    <div class="palette-generator__main">
      <VStack :gap="5">
        <template v-if="labView === 'themes'">
          <VStack :gap="2">
            <Heading :level="1">Existing theme comparison</Heading>
            <Text color="secondary">Compare the selected Astryx theme with newly generated ramps from the same source colors.</Text>
          </VStack>
          <PaletteThemeComparison :theme="selectedTheme" :results="themeResults" />
        </template>
        <template v-else>
          <VStack :gap="2">
            <Heading :level="1">Tonal palette decision lab</Heading>
            <Text color="secondary">Compare complete recipes, preserve declared anchors, and inspect light and dark output before selecting a canonical algorithm.</Text>
          </VStack>
          <VStack :gap="2" class="palette-generator__instructions">
            <Heading :level="3">How to read this experiment</Heading>
            <Text type="supporting" color="secondary">An algorithm version names a fixed recipe. If its behavior changes later, it needs a new version so existing themes do not silently change.</Text>
            <Text type="supporting" color="secondary">
              Vibrancy is hue-, tone-, and mode-aware. Exact anchors must be preserved. Bounded anchors may move only within the stated ΔE.
              Preferred anchors may move and report the difference. Anchor corrections taper through neighboring stops.
            </Text>
            <Text type="supporting" color="secondary">
              Dark ramps are generated separately from light ramps. The preview uses a near-white neutral for body text.
              Contrast and context still need semantic review.
            </Text>
            <Text type="supporting" color="secondary">Transparency and compositing belong to semantic token usage and adoption guidance.</Text>
          </VStack>
          <PaletteGeneratorResults v-if="results[0]" :result="results[0]" :comparison="results[1]" />
        </template>
      </VStack>
    </div>
  </div>
</template>

<style scoped>
.palette-generator { display: flex; block-size: 100vh; overflow: hidden; background: var(--color-background-surface, #fff); }
.palette-generator__sidebar { flex: 0 0 380px; padding: 8px; }
.palette-generator__panel { display: flex; flex-direction: column; block-size: 100%; overflow: hidden;
  border: 1px solid var(--color-border, #ddd); border-radius: 16px; background: var(--color-background-card, #fff); }
.palette-generator__header { padding: 16px; border-block-end: 1px solid var(--color-border, #ddd); }
.palette-generator__controls { flex: 1; min-block-size: 0; overflow: auto; padding: 16px; }
.palette-generator__main { flex: 1; min-inline-size: 0; overflow: auto; padding: 24px; }
.palette-generator__label { min-inline-size: 74px; flex-shrink: 0; }
.palette-generator__instructions { padding: 16px; border: 1px solid var(--color-border, #ddd);
  border-radius: 12px; background: var(--color-background-card, #fff); }
.palette-generator__error { color: var(--color-text-red, #b42318); }
.palette-generator__add { font-size: 16px; }
@media (max-width: 760px) {
  .palette-generator { flex-direction: column; block-size: auto; }
  .palette-generator__sidebar { flex-basis: auto; }
}
</style>
