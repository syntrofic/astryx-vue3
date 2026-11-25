<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, h, type CSSProperties, type VNode} from 'vue';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {proportional, Table, type TableColumn} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import {useThemeDefinition} from '@syntrofic/core/theme';
import FoundationMotionPreview from './FoundationMotionPreview.vue';
import {colorSides, durationOrder, radiusOrder, tokenNames, tokenValue, typographySamples} from './foundationTokens';

const props = defineProps<{category: string}>();
const theme = useThemeDefinition();

type TokenRow = {
  id: string;
  tokenName: string;
  value: string;
  dark?: string;
  sampleText?: string;
  fontFamily?: string;
  fontSize?: string;
  fontWeight?: string;
  leading?: string;
  lineHeight?: string;
};
type TokenTable = {id: string; heading?: string; data: TokenRow[]; columns: TableColumn<TokenRow>[]};

const token = {key: 'tokenName', header: 'Token'};
const valueColumn = {key: 'value', header: 'Value', renderCell: (row: TokenRow) => code(row.value)};
const values = (prefix: string, order?: string[]): TokenRow[] => tokenNames(theme.value, prefix, order).map(name => ({
  id: name, tokenName: name, value: tokenValue(theme.value, name),
}));

function code(value: string): VNode {
  return h(Text, {type: 'code', color: 'secondary'}, {default: () => value});
}

function example(value: string, preview: VNode): VNode {
  return h(HStack, {gap: 2, align: 'center'}, {default: () => [preview, code(value)]});
}

function swatch(value: string, mode?: 'light' | 'dark'): VNode {
  return h('div', {class: ['foundation-table__swatch', mode && `foundation-table__swatch--${mode}`],
    style: mode ? undefined : {backgroundColor: value}, 'aria-hidden': 'true'},
  mode ? [h('div', {class: 'foundation-table__swatch-inner', style: {backgroundColor: value}})] : undefined);
}

function sampleBox(kind: string, style: CSSProperties): VNode {
  return h('div', {class: `foundation-table__${kind}`, style, 'aria-hidden': 'true'});
}

function colors(): TokenTable {
  const fields = Object.values(theme.value?.__inputTokens ?? {});
  const dual = fields.some(Array.isArray) || Object.values(theme.value?.tokens ?? {}).some(value => colorSides(value) != null);
  const data = values('--color-').map(row => ({...row, dark: tokenValue(theme.value, row.tokenName, 'dark')}));
  const light = {key: 'value', header: dual ? 'Light' : 'Value', renderCell: (row: TokenRow) =>
    example(row.value, swatch(row.value, dual ? 'light' : undefined))};
  const dark = {key: 'dark', header: 'Dark', renderCell: (row: TokenRow) =>
    example(row.dark ?? '', swatch(row.dark ?? '', 'dark'))};
  return {id: 'color', data, columns: dual ? [token, light, dark] : [token, light]};
}

function typography(): TokenTable {
  const data = Object.entries(typographySamples).map(([name, sampleText]) => {
    const fontFamily = tokenValue(theme.value, `--font-family-${/^(heading|display)/.test(name) ? 'heading' : name === 'code' ? 'code' : 'body'}`);
    const fontSize = tokenValue(theme.value, `--text-${name}-size`);
    const fontWeight = tokenValue(theme.value, `--text-${name}-weight`);
    const lineHeight = tokenValue(theme.value, `--text-${name}-leading`);
    const pixels = Math.round(Number.parseFloat(lineHeight) * Number.parseFloat(fontSize));
    return {id: name, tokenName: name, value: fontSize, sampleText, fontFamily, fontSize, fontWeight,
      lineHeight, leading: pixels ? `${lineHeight} (${pixels}px)` : lineHeight};
  });
  return {id: 'type', data, columns: [
    {key: 'sampleText', header: 'Style', width: proportional(2), renderCell: row => h('span', {
      class: 'foundation-table__type-sample', style: {fontFamily: row.fontFamily, fontSize: row.fontSize,
        fontWeight: row.fontWeight, lineHeight: row.lineHeight},
    }, row.sampleText)},
    {key: 'fontFamily', header: 'Font', renderCell: row => row.fontFamily?.split(',')[0]?.trim()},
    {key: 'fontSize', header: 'Size'}, {key: 'fontWeight', header: 'Weight'}, {key: 'leading', header: 'Leading'},
  ]};
}

function motion(kind: 'duration' | 'easing'): TokenTable {
  return {
    id: kind, heading: kind === 'duration' ? 'Duration' : 'Easing',
    data: kind === 'duration' ? values('--duration-', durationOrder) : values('--ease-'),
    columns: [token, {key: 'value', header: 'Value', renderCell: row =>
      example(row.value, h(FoundationMotionPreview, {kind, value: row.value}))}],
  };
}

const tables = computed<TokenTable[]>(() => {
  switch (props.category) {
    case 'color': return [colors()];
    case 'spacing': return [{id: 'spacing', data: values('--spacing-'), columns: [
      token, {key: 'value', header: 'Value', renderCell: row =>
        example(row.value, sampleBox('spacing', {width: row.value}))},
    ]}];
    case 'typography': return [typography()];
    case 'shadow': return [{id: 'elevation', data: values('--shadow-'), columns: [
      token, {key: 'value', header: 'Value', renderCell: row =>
        example(row.value, sampleBox('shadow', {boxShadow: row.value}))},
    ]}];
    case 'radius': return [
      {id: 'radius', heading: 'Radius', data: values('--radius-', radiusOrder), columns: [
        token, valueColumn, {key: 'example', header: 'Example', renderCell: row =>
          sampleBox('radius', {borderRadius: row.value})},
      ]},
      {id: 'border', heading: 'Border', data: values('--border-'), columns: [
        token, valueColumn, {key: 'example', header: 'Example', renderCell: row =>
          sampleBox('border', {borderBottomWidth: row.value})},
      ]},
    ];
    case 'duration':
    case 'easing':
    case 'motion': return [motion('duration'), motion('easing')];
    default: return [];
  }
});
</script>

<template>
  <VStack :gap="6">
    <VStack v-for="table in tables" :key="table.id" :gap="3">
      <Heading v-if="table.heading" :level="3">{{ table.heading }}</Heading>
      <div v-if="table.data.length" class="foundation-table__scroller">
        <Table :data="table.data" :columns="table.columns" density="spacious" dividers="rows" has-hover />
      </div>
    </VStack>
  </VStack>
</template>

<style>
.foundation-table__scroller { overflow-x: auto; }
.foundation-table__swatch {
  display: flex; align-items: center; justify-content: center; flex-shrink: 0;
  width: 28px; height: 28px; border: 1px solid var(--color-border); border-radius: var(--radius-element);
}
.foundation-table__swatch--light { background: #fff; }
.foundation-table__swatch--dark { background: #1c1c1e; }
.foundation-table__swatch-inner { width: 20px; height: 20px; border-radius: var(--radius-inner); }
.foundation-table__spacing {
  min-width: 2px; max-width: 64px; height: 12px; flex-shrink: 0;
  border-radius: var(--radius-element); background: var(--color-accent); opacity: 0.6;
}
.foundation-table__shadow {
  width: 32px; height: 24px; flex-shrink: 0; border-radius: var(--radius-element);
  background: var(--color-background-surface);
}
.foundation-table__radius {
  width: 96px; height: 96px; flex-shrink: 0; border: 2px solid var(--color-accent);
  background: var(--color-accent-muted);
}
.foundation-table__border { width: 96px; height: 0; flex-shrink: 0; border-bottom: solid var(--color-border-emphasized); }
.foundation-table__type-sample { color: var(--color-text-primary); white-space: nowrap; }
</style>
