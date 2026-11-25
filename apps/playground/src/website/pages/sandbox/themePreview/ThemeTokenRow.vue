<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, ref, watch} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Popover} from '@syntrofic/core/Popover';
import {getTokenLabel} from './colorCategories';
import type {Mode, RampSeed} from './colorMath';
import {parseTokenColor, type SnapAuditEntry} from './themeAudit';
import {
  buildModeOverride, composeAlphaHex, formatHexWithAlpha, normalizeHex, type ModeOverride,
} from './themeOverrides';
import ThemeTokenEditor from './ThemeTokenEditor.vue';

const props = defineProps<{snap: SnapAuditEntry; mode: Mode; rampSeeds: RampSeed[]; defaultValue?: string; override?: ModeOverride}>();
const emit = defineEmits<{choose: [override: ModeOverride]; reset: []}>();
const open = ref(false);
watch(() => props.mode, () => { open.value = false; });
const name = computed(() => props.snap.name);
const label = computed(() => getTokenLabel(name.value));
const isDark = computed(() => props.mode === 'dark');
const match = computed(() => isDark.value ? props.snap.darkMatch : props.snap.lightMatch);
const snapsCleanly = computed(() => match.value?.verdict === 'exact' || match.value?.verdict === 'snapped');
const activeHex = computed(() => props.override ? normalizeHex(props.override.hex)
  : (isDark.value ? props.snap.dark : props.snap.light) ?? '');
const activeAlpha = computed(() => props.override?.alpha ?? (isDark.value ? props.snap.alphaDark : props.snap.alphaLight));
const activeColor = computed(() => activeHex.value ? composeAlphaHex(activeHex.value, activeAlpha.value) : '');
const defaultParsed = computed(() => parseTokenColor(props.defaultValue));
const defaultHex = computed(() => isDark.value ? defaultParsed.value.dark : defaultParsed.value.light);
const defaultAlpha = computed(() => isDark.value ? defaultParsed.value.alphaDark : defaultParsed.value.alphaLight);
const defaultColor = computed(() => defaultHex.value ? composeAlphaHex(defaultHex.value, defaultAlpha.value) : 'transparent');
const pick = computed(() => props.override?.kind === 'palette' ? props.override : match.value);
const displayValue = computed(() => {
  const paletteLabel = props.override?.kind === 'palette' ? props.override : !props.override && snapsCleanly.value ? match.value : null;
  const base = paletteLabel ? `${paletteLabel.rampName} T${paletteLabel.tone}` : activeHex.value;
  return activeAlpha.value < 1 ? `${base} · ${Math.round(activeAlpha.value * 100)}%` : base;
});

function choose(override: ModeOverride) {
  emit('choose', override);
  open.value = false;
}

function snapToMatch() {
  const candidate = match.value;
  const seed = props.rampSeeds.find(ramp => ramp.name === candidate?.rampName);
  if (seed && candidate) choose(buildModeOverride(seed, candidate.tone, props.mode, activeAlpha.value));
}
</script>

<template>
  <div class="theme-token-row">
    <div class="theme-token-row__label">
      <span :title="name">{{ label }}</span>
      <code :title="name">{{ name }}</code>
      <small v-if="snap.indirect">indirect (var() reference)</small>
    </div>
    <div class="theme-token-row__editor">
      <div class="theme-token-row__default" :class="{'theme-token-row__default--missing': !defaultHex}"
        :style="{backgroundColor: defaultColor}"
        :title="defaultHex ? `Original (Astryx default): ${formatHexWithAlpha(defaultHex, defaultAlpha)}` : 'No Astryx default — token added by theme'"
        :aria-label="defaultHex ? `Original default value: ${defaultColor}` : 'No default value'" />
      <Popover :is-open="open" @open-change="open = $event" :is-enabled="!snap.indirect" placement="below" alignment="end" :width="300" :has-close-button="false">
        <button type="button" class="theme-token-row__trigger" :class="{'theme-token-row__trigger--edited': override}"
          :disabled="snap.indirect" :aria-label="`Edit ${label} (${mode}) — current value: ${activeColor}`">
          <span class="theme-token-row__chip" :style="{background: activeColor || '#000000'}" aria-hidden="true" />
          <span class="theme-token-row__display">{{ displayValue }}</span>
        </button>
        <template #content>
          <ThemeTokenEditor v-if="open" :token="name" :mode="mode" :active-hex="activeHex || '#000000'" :active-alpha="activeAlpha"
            :initial-tab="override?.kind === 'palette' || (!override && snapsCleanly) ? 'palette' : 'custom'"
            :ramp-seeds="rampSeeds" :initial-ramp="pick?.rampName" :initial-tone="pick?.tone" @choose="choose" />
        </template>
      </Popover>
      <Button v-if="override" label="reset" variant="ghost" size="sm" :on-click="() => emit('reset')" />
      <Button v-else-if="match && !snapsCleanly" label="snap" variant="ghost" size="sm"
        :tooltip="`Snap to ${match.rampName} T${match.tone}${activeAlpha < 1 ? ` · ${Math.round(activeAlpha * 100)}%` : ''} (ΔE ${match.deltaE.toFixed(1)})`"
        :on-click="snapToMatch" />
    </div>
  </div>
</template>

<style scoped>
.theme-token-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: 10px; align-items: center; padding-block: 8px; border-bottom: 1px solid var(--color-border); }
.theme-token-row__label { display: flex; flex-direction: column; gap: 2px; min-width: 0; font-size: 12px; font-weight: 500; }
.theme-token-row__label span, .theme-token-row__label code, .theme-token-row__display { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.theme-token-row__label code { font: 10px var(--font-family-code); color: var(--color-text-secondary); }
.theme-token-row__label small { font-size: 9.5px; font-style: italic; color: var(--color-text-secondary); }
.theme-token-row__editor { display: grid; grid-template-columns: 28px minmax(0, 1fr) auto; column-gap: 8px; align-items: center; width: min(240px, 49vw); }
.theme-token-row__default { width: 28px; height: 28px; border: 1px solid var(--color-border-emphasized); border-radius: 6px; }
.theme-token-row__default--missing { background-image: repeating-linear-gradient(45deg, transparent 0 4px, var(--color-background-muted) 4px 5px); }
.theme-token-row__trigger {
  appearance: none; display: flex; align-items: center; gap: 8px; padding-inline-end: 10px; border-radius: 6px;
  border: 1px solid var(--color-border); background: var(--color-background-body); color: var(--color-text-primary);
  font: 11px var(--font-family-body); cursor: pointer; min-width: 0; width: 100%; height: 30px;
}
.theme-token-row__trigger--edited { border-color: var(--color-text-accent); color: var(--color-text-accent); }
.theme-token-row__trigger:disabled { cursor: default; }
.theme-token-row__chip { width: 28px; height: 28px; border-radius: 5px 0 0 5px; border-inline-end: 1px solid var(--color-border); flex-shrink: 0; }
.theme-token-row__display { min-width: 0; flex: 1; text-align: start; }
</style>
