<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, h} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {NumberInput} from '@syntrofic/core/NumberInput';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Table, type TableColumn} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import {
  SEMANTIC_TOKENS, SPACING_PRESETS, getCurrentProfile, getMobileProfile,
  type MobileIntensity, type MobileTokenOverridesByBase, type SemanticTokenId,
} from './mobileSpacingData';

const props = defineProps<{spacingBase: number; intensity: MobileIntensity; overridesByBase: MobileTokenOverridesByBase}>();
const emit = defineEmits<{change: [id: SemanticTokenId, value: number]; reset: []}>();
const overrides = computed(() => props.overridesByBase[props.spacingBase] ?? {});
type OverrideRow = {
  id: SemanticTokenId; role: string; token: string; scope: string; current: number; calculated: number; value: number;
};
type TokenRow = {id: SemanticTokenId; token: string; role: string; scope: string; multiplier: number; proposed: Record<string, number>};
const rows = computed<OverrideRow[]>(() => {
  const current = getCurrentProfile(props.spacingBase);
  const candidate = getMobileProfile(props.spacingBase, props.intensity);
  return SEMANTIC_TOKENS.map(item => ({
    id: item.id, role: item.label, token: item.token, scope: item.componentScope, current: current[item.id],
    calculated: candidate[item.id], value: overrides.value[item.id] ?? candidate[item.id],
  }));
});
const overrideColumns: TableColumn<OverrideRow>[] = [
  {key: 'role', header: 'Role'},
  {key: 'token', header: 'Token', renderCell: row => h(Text, {type: 'code'}, () => row.token)},
  {key: 'scope', header: 'Scope'},
  {key: 'current', header: 'Current', renderCell: row => `${row.current}px`},
  {key: 'calculated', header: 'Calculated', renderCell: row => `${row.calculated}px`},
  {key: 'value', header: 'Mobile value', renderCell: row => h(NumberInput, {
    label: `${row.role} mobile value`, isLabelHidden: true, value: row.value, min: 0, max: 128, step: 1,
    units: 'px', size: 'sm', width: 112, isWheelEnabled: false,
    onChange: (next: number | null) => emit('change', row.id, next ?? row.calculated),
  })},
];
const tokenRows = computed<TokenRow[]>(() => {
  const profiles = SPACING_PRESETS.map(preset => ({label: preset.label,
    values: getMobileProfile(preset.value, props.intensity, props.overridesByBase[preset.value]),
  }));
  return SEMANTIC_TOKENS.map(item => ({
    id: item.id, token: item.token, role: item.label, scope: item.componentScope, multiplier: item.currentMultiplier,
    proposed: Object.fromEntries(profiles.map(profile => [profile.label, profile.values[item.id]])),
  }));
});
const columns: TableColumn<TokenRow>[] = [
  {key: 'role', header: 'Role'},
  {key: 'token', header: 'Token', renderCell: row => h(Text, {type: 'code'}, () => row.token)},
  {key: 'scope', header: 'Component scope'},
  ...SPACING_PRESETS.map((preset): TableColumn<TokenRow> => ({
    key: preset.label,
    header: `${preset.label} · ${preset.value}px base`,
    renderCell: row => h(HStack, {gap: 1, wrap: 'wrap'}, () => [
      h(Text, {type: 'body'}, () => `${preset.value * row.multiplier}px`),
      h(Text, {type: 'body', color: 'secondary'}, () => '→'),
      h('span', {class: 'spacing-tokens__changed'}, `${row.proposed[preset.label]}px`),
    ]),
  })),
];
</script>

<template>
  <VStack :gap="4" class="spacing-tokens">
    <VStack :gap="1">
      <Heading :level="2">Mobile semantic spacing contract</Heading>
      <Text type="body" color="secondary">
        These are the semantic token roles the preview exercises. The formula is a design tool for candidate values.
        The theme should publish explicit token values per spacing preset.
      </Text>
    </VStack>
    <VStack :gap="1" class="spacing-tokens__formula">
      <Text type="label">Candidate formula</Text>
      <Text type="code">mobile(s, base, intensity) = s - base × intensity</Text>
      <Text type="body" color="secondary">
        Recommended intensity keeps compact unchanged, makes default slightly tighter, and uses a full one-step reduction
        for L and XL. The slider can override that intensity, and custom token values still win.
      </Text>
    </VStack>
    <VStack :gap="2">
      <HStack :gap="2" justify="between" wrap="wrap">
        <VStack :gap="0.5">
          <Heading :level="3">Customize mobile token values</Heading>
          <Text type="body" color="secondary">Overrides apply to the selected spacing preset when Mobile proposal is enabled.</Text>
        </VStack>
        <Button label="Reset custom values" size="sm" :is-disabled="!Object.keys(overrides).length" :on-click="() => emit('reset')" />
      </HStack>
      <div class="spacing-tokens__scroll">
        <Table :data="rows" :columns="overrideColumns" id-key="id" density="spacious" dividers="rows" />
      </div>
    </VStack>
    <VStack :gap="2">
      <Heading :level="3">Semantic tokens across spacing presets</Heading>
      <div class="spacing-tokens__scroll">
        <Table :data="tokenRows" :columns="columns" id-key="id" density="spacious" dividers="rows" />
      </div>
    </VStack>
  </VStack>
</template>

<style scoped>
.spacing-tokens { width: min(100%, 1280px); margin-inline: auto; padding: var(--spacing-6); border: 1px solid var(--color-border);
  border-radius: var(--radius-container); background: var(--color-background-card); box-shadow: var(--shadow-raised); }
.spacing-tokens__formula { padding: var(--spacing-4); border-radius: var(--radius-container); background: var(--color-background-surface); }
.spacing-tokens__scroll { overflow-x: auto; }
.spacing-tokens :deep(.spacing-tokens__changed) { color: var(--color-text-accent); font-weight: 600; }
@media (max-width: 640px) { .spacing-tokens { padding: var(--spacing-3); } }
</style>
