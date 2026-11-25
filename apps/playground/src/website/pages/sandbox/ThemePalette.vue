<script setup lang="ts">
// Adapted from Astryx v0.7.17 ThemePalettePreview (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, shallowRef, watch} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Banner} from '@syntrofic/core/Banner';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {LayerProvider} from '@syntrofic/core/Layer';
import {ProgressBar} from '@syntrofic/core/ProgressBar';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';
import {Spinner} from '@syntrofic/core/Spinner';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Switch} from '@syntrofic/core/Switch';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {Theme, type DefinedTheme} from '@syntrofic/core/theme';
import '../../data/themes';
import sampleData from './palettes.generated.json';
import builtTokens from './themePreview/builtThemeTokens.generated.json';
import type {Mode, RampSeed} from './themePreview/colorMath';
import {auditSnapToRamps, buildTonalUsageMap, diffThemeTokens, tonalUsageKey} from './themePreview/themeAudit';
import {
  buildOverrideCSSVars, composeAlphaHex, overridesReducer,
  type OverridesAction, type OverridesMap, type SerializeContext,
} from './themePreview/themeOverrides';
import ThemeAuditDrawer from './themePreview/ThemeAuditDrawer.vue';

interface Swatch {name: string; hex: string; dark?: {name: string; hex: string}}
interface Ramp {name: string; sourceHex: string; semantic?: string; note?: string; hue: number; chroma: number; stops: {tone: number; hex: string}[]}
interface Palette {
  name: string; title: string; subtitle: string; modes: Mode[]; display: string | null;
  shadowDescription: string | null; swatches: Swatch[]; ramps: Partial<Record<Mode, Ramp[]>>;
}

const props = defineProps<{themeName: string}>();
const palettes = sampleData as Palette[];
const palette = computed(() => palettes.find(item => item.name === props.themeName) ?? palettes[0]!);
const builtThemeTokens: Record<string, Record<string, string>> = builtTokens;
const theme = computed<DefinedTheme>(() => ({
  name: palette.value.name, __built: true, tokens: builtThemeTokens[palette.value.name] ?? {},
}));
const auditTheme: DefinedTheme = {name: 'neutral', __built: true, tokens: builtThemeTokens.neutral ?? {}};
const ramps = computed<RampSeed[]>(() => {
  const tonal = palette.value.ramps;
  const light = tonal.light ?? tonal.dark ?? [];
  function tones(ramp: Ramp) {
    return Object.fromEntries(ramp.stops.map(stop => [stop.tone, stop.hex]));
  }
  return light.map(ramp => {
    const dark = tonal.dark?.find(candidate => candidate.name === ramp.name);
    return {
      name: ramp.name, sourceHex: ramp.sourceHex, semantic: ramp.semantic, tones: tones(ramp),
      dark: dark ? {sourceHex: dark.sourceHex, tones: tones(dark)} : undefined,
    };
  });
});
const snap = computed(() => auditSnapToRamps(theme.value, ramps.value));
const diff = computed(() => diffThemeTokens(theme.value));
const overrides = shallowRef<OverridesMap>({});
watch(() => palette.value.name, () => { overrides.value = {}; });
const serializeContext = computed<SerializeContext>(() => ({
  currentTokenValues: Object.fromEntries(snap.value.map(entry => [entry.name, {
    light: entry.light ? composeAlphaHex(entry.light, entry.alphaLight) : null,
    dark: entry.dark ? composeAlphaHex(entry.dark, entry.alphaDark) : null,
  }])),
}));
const overrideVars = computed(() => buildOverrideCSSVars(overrides.value, serializeContext.value));
const usage = computed(() => buildTonalUsageMap(snap.value, overrides.value));
const tonalRows = computed(() => Object.fromEntries(palette.value.modes.map(mode => [
  mode, (palette.value.ramps[mode] ?? []).map(ramp => ({
    ...ramp,
    stops: ramp.stops.map(stop => {
      const uses = usage.value[tonalUsageKey(ramp.name, mode, stop.tone)] ?? [];
      const lines = uses.slice(0, 4).map(token => `· ${token.name} (ΔE ${token.deltaE.toFixed(1)})`);
      if (uses.length > 4) lines.push(`· +${uses.length - 4} more`);
      return {...stop, count: uses.length, title: [`${ramp.name} T${stop.tone}: ${stop.hex}`, ...lines].join('\n')};
    }),
  })),
])));

function edit(action: OverridesAction) {
  overrides.value = overridesReducer(overrides.value, action);
}
const displays = ['display-1', 'display-2', 'display-3'] as const;
const headings = [1, 2, 3, 4] as const;
const statuses = ['info', 'success', 'warning', 'error'] as const;
const colors = ['blue', 'cyan', 'green', 'orange', 'pink', 'purple', 'red', 'teal', 'yellow'] as const;
const buttons = ['primary', 'secondary', 'ghost', 'destructive'] as const;
const cards = ['default', 'transparent', 'muted', 'gray', ...colors] as const;
const spinnerSizes = ['sm','md','lg','xl'] as const;
const elevations = ['none', 'low', 'med', 'high'] as const;
const fields = [
  {label: 'Default', value: '', status: undefined},
  {label: 'Success', value: 'Available', status: {type: 'success' as const, message: 'Looks good!'}},
  {label: 'Error', value: '', status: {type: 'error' as const, message: 'This field is required.'}},
  {label: 'Warning', value: 'Check me', status: {type: 'warning' as const, message: 'This value may cause issues.'}},
  {label: 'Disabled', value: 'Disabled input', disabled: true, status: undefined},
];
const label = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);
const surfaceNames = ['body', 'surface', 'card', 'popover'] as const;
const forMode = (swatch: Swatch, mode: Mode) => mode === 'dark' && swatch.dark ? swatch.dark : swatch;
</script>

<template>
  <Theme :theme="theme" :mode="palette.modes[0] ?? 'light'">
    <VStack :gap="6" class="palette-page" :style="overrideVars">
      <VStack :gap="2">
        <Heading :level="1">{{ palette.title }}</Heading>
        <Text color="secondary">{{ palette.subtitle }}</Text>
      </VStack>
      <Theme v-for="mode in palette.modes" :key="mode" :theme="theme" :mode="mode">
        <VStack :gap="3" :padding="4" class="palette-page__column" :style="overrideVars">
          <Text v-if="palette.modes.length > 1" type="label">{{ label(mode) }} Mode</Text>
          <Heading :level="2">Tonal Palettes</Heading>
          <Text type="supporting" color="secondary">
            Full HCT tonal ramps from black (T0) to white (T100).
            <template v-if="mode === 'dark'">Dark mode uses the ramp’s dark values when available.</template>
            Markers show tone steps consumed by theme tokens. Open Tokens for the full report.
          </Text>
          <div v-for="ramp in tonalRows[mode]" :key="ramp.name" class="palette-page__ramp">
            <Text type="supporting" weight="bold" class="palette-page__ramp-label">
              {{ ramp.name }}
              <small v-if="ramp.semantic">= {{ ramp.semantic }}</small>
              <small v-if="ramp.note">{{ ramp.note }}</small>
            </Text>
            <div class="palette-page__strip">
              <span v-for="stop in ramp.stops" :key="stop.tone"
                :style="{backgroundColor: stop.hex, color: stop.tone < 55 ? '#fff' : '#000'}"
                :title="stop.title">
                {{ stop.tone }}
                <span v-if="stop.count" class="palette-page__marker" :aria-label="`${stop.count} mapped tokens`">
                  {{ stop.count > 1 ? stop.count : '●' }}
                </span>
              </span>
            </div>
          </div>
        </VStack>
      </Theme>
      <div class="palette-page__columns">
        <Theme v-for="mode in palette.modes" :key="mode" :theme="theme" :mode="mode">
          <VStack :gap="5" :padding="4" class="palette-page__column" :style="overrideVars">
            <Heading :level="2">{{ label(mode) }} Mode</Heading>
            <VStack v-if="palette.swatches.length" :gap="2">
              <Heading :level="3">Core Palette</Heading>
              <HStack :gap="2" wrap="wrap">
                <VStack v-for="swatch in palette.swatches" :key="swatch.name" :gap="1" class="palette-page__sample">
                  <div class="palette-page__swatch" :style="{backgroundColor: forMode(swatch, mode).hex}" :title="forMode(swatch, mode).hex" />
                  <Text type="supporting">{{ forMode(swatch, mode).name }}</Text>
                </VStack>
              </HStack>
            </VStack>
            <VStack v-if="palette.display" :gap="2">
              <Heading :level="3">Display Text ({{ palette.display }})</Heading>
              <Text v-for="(display, index) in displays" :key="display" :type="display">Display {{ index + 1 }}</Text>
            </VStack>
            <VStack :gap="2">
              <Heading :level="3">Text Hierarchy (1.25 scale, 14px base)</Heading>
              <Heading v-for="level in headings" :key="level" :level="level" :accessibility-level="4">Heading {{ level }}</Heading>
              <Text type="body">Body — primary</Text>
              <Text type="body" color="secondary">Body — secondary</Text>
              <Text type="supporting">Supporting</Text>
              <Text color="disabled">Disabled</Text>
            </VStack>
            <VStack :gap="2">
              <Heading :level="3">Semantic Badges</Heading>
              <HStack :gap="1" wrap="wrap">
                <Badge v-for="variant in [...statuses, 'neutral' as const]" :key="variant" :variant="variant" :label="label(variant)" />
              </HStack>
              <Heading :level="3">Categorical Badges</Heading>
              <HStack :gap="1" wrap="wrap">
                <Badge v-for="variant in colors" :key="variant" :variant="variant" :label="label(variant)" />
              </HStack>
            </VStack>
            <VStack :gap="2">
              <Heading :level="3">Banners</Heading>
              <Banner v-for="status in statuses" :key="status" :status="status" :title="label(status)" />
              <Heading :level="3">Inputs</Heading>
              <TextInput v-for="field in fields" :key="field.label" :label="field.label"
                :default-value="field.value" :status="field.status" :is-disabled="field.disabled" />
            </VStack>
            <VStack :gap="2">
              <Heading :level="3">Buttons</Heading>
              <HStack v-for="disabled in [false, true]" :key="Number(disabled)" :gap="1" wrap="wrap">
                <Button v-for="variant in buttons" :key="variant" :variant="variant" :label="label(variant)" :is-disabled="disabled" />
              </HStack>
              <Heading :level="3">Spinners</Heading>
              <HStack :gap="3" v-align="center" wrap="wrap"><Spinner v-for="size in spinnerSizes" :key="size" :size="size" /></HStack>
              <Heading :level="3">Progress</Heading>
              <ProgressBar :value="75" label="Progress" has-value-label />
              <ProgressBar :value="40" label="Upload" variant="success" />
              <ProgressBar :value="90" label="Storage" variant="warning" />
              <ProgressBar is-indeterminate label="Loading..." />
            </VStack>
            <VStack :gap="2">
              <Heading :level="3">Controls</Heading>
              <CheckboxInput label="Enable notifications" :default-value="true" />
              <CheckboxInput label="Auto-save drafts" :default-value="false" />
              <CheckboxInput label="Show previews" :default-value="true" />
              <RadioList label="Display mode" default-value="comfortable">
                <RadioListItem value="compact" label="Compact" /><RadioListItem value="comfortable" label="Comfortable" />
                <RadioListItem value="spacious" label="Spacious" />
              </RadioList>
              <Switch label="Dark mode" :default-value="true" /><Switch label="Reduce motion" />
              <Switch label="High contrast" />
            </VStack>
            <VStack :gap="2">
              <Heading :level="3">Card Variants</Heading>
              <HStack :gap="1" wrap="wrap">
                <Card v-for="variant in cards" :key="variant" :variant="variant" :padding="2">
                  <Text type="supporting" weight="bold">{{ label(variant) }}</Text>
                </Card>
              </HStack>
              <Heading :level="3">Surfaces</Heading>
              <HStack :gap="2" wrap="wrap">
                <Text v-for="surface in surfaceNames" :key="surface" type="supporting" class="palette-page__surface"
                  :style="{backgroundColor: `var(--color-background-${surface})`}">{{ label(surface) }}</Text>
              </HStack>
              <Heading :level="3">Elevations</Heading>
              <Text v-if="palette.shadowDescription" type="supporting" color="secondary">{{ palette.shadowDescription }}</Text>
              <HStack :gap="2" wrap="wrap">
                <Card v-for="elevation in elevations" :key="elevation" :elevation="elevation" :padding="3">{{ label(elevation) }}</Card>
              </HStack>
            </VStack>
          </VStack>
        </Theme>
      </div>
    </VStack>
  </Theme>
  <Theme :theme="auditTheme" mode="light">
    <LayerProvider>
      <ThemeAuditDrawer :key="palette.name" :theme-name="palette.name" :snap="snap" :diff="diff"
        :ramp-seeds="ramps" :overrides="overrides" :context="serializeContext" @edit="edit" />
    </LayerProvider>
  </Theme>
</template>

<style scoped>
.palette-page {
  box-sizing: border-box;
  min-block-size: 100vh;
  padding-block: 40px;
  padding-inline: max(32px, calc((100% - 1280px) / 2));
  background: var(--color-background-body);
  color: var(--color-text-primary);
}
.palette-page__columns { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(480px, 100%), 1fr)); gap: var(--spacing-3); }
.palette-page__column { background: var(--color-background-body); color: var(--color-text-primary); border: 1px solid var(--color-border); border-radius: var(--radius-container); }
.palette-page__sample { max-inline-size: 96px; }
.palette-page__swatch { inline-size: 64px; block-size: 40px; border: 1px solid var(--color-border); border-radius: var(--radius-element); }
.palette-page__surface { padding: var(--spacing-2); border: 1px solid var(--color-border); border-radius: var(--radius-element); }
.palette-page__ramp { display: grid; grid-template-columns: 116px minmax(0, 1fr); gap: var(--spacing-2); min-inline-size: 0; }
.palette-page__ramp-label small { display: block; font-size: 9px; opacity: 0.6; }
.palette-page__strip { display: flex; overflow: auto; border-radius: var(--radius-element); }
.palette-page__strip > span { position: relative; padding: 2px 2px 12px; min-inline-size: 19px; flex: 1; font-size: 10px; text-align: center; }
.palette-page__marker { position: absolute; inset-inline: 0; bottom: 1px; font-size: 8px; font-weight: 700; line-height: 9px; }
</style>
