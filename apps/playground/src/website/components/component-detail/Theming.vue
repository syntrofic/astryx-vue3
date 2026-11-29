<script setup lang="ts">
import {computed, h} from 'vue';
import {Banner} from '@syntrofic/core/Banner';
import {Card} from '@syntrofic/core/Card';
import {Divider} from '@syntrofic/core/Divider';
import {VStack} from '@syntrofic/core/Stack';
import {Table, pixel} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import type {ComponentEntry, ComponentVar, ThemingTarget} from '../../data/componentLibrary';
import {publicVars} from '../../data/componentLibrary';
import CodeExampleBlock from './CodeExampleBlock.vue';

const props = defineProps<{comp: ComponentEntry}>();

function configKey(target: ThemingTarget) {
  return target.className.startsWith('astryx-') ? target.className.slice('astryx-'.length) : target.className;
}
function dataAttrForName(name: string) {
  return `data-${name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()}`;
}
function targetDataAttributes(target: ThemingTarget) {
  return [...(target.visualProps ?? []), ...(target.states ?? [])].map(dataAttrForName);
}
function targetPropValues(target: ThemingTarget) {
  if (!target.visualProps?.length) return [];
  if (target.visualProps.includes('variant')) {
    const variant = props.comp.props.find(prop => prop.name === 'variant');
    if (variant?.type.includes('|')) {
      return variant.type.replace(/['"]/g, '').split('|').map(value => value.trim()).filter(Boolean);
    }
  }
  return target.visualProps;
}
function buildDefineThemeExample() {
  const targets = props.comp.theming?.targets ?? [];
  const root = targets[0];
  if (!root) return '';
  const lines = ['components: {', `  '${configKey(root)}': {`, '    base: { /* CSS properties */ },'];
  if (root.visualProps?.length) lines.push(`    '${root.visualProps[0]}:value': { /* prop-specific */ },`);
  if (root.states?.length) lines.push(`    '${root.states[0]}': { /* state-specific */ },`);
  lines.push('  },');
  const sub = targets[1];
  if (sub) {
    lines.push(`  '${configKey(sub)}': {`, '    base: { /* CSS properties */ },');
    if (sub.states?.length) lines.push(`    '${sub.states[0]}': { /* state-specific */ },`);
    lines.push('  },');
  }
  lines.push('}');
  return lines.join('\n');
}

const targets = computed(() => props.comp.theming?.targets ?? []);
const vars = computed(() => publicVars(props.comp.theming));
const targetData = computed(() => targets.value.map(target => ({
  key: configKey(target),
  className: target.className,
  dataAttrs: targetDataAttributes(target),
  props: targetPropValues(target),
  states: target.states ?? [],
})) as Record<string, unknown>[]);
const targetColumns = [
  {key: 'key', header: 'Config key', width: pixel(180), renderCell: (item: Record<string, unknown>) => h(Text, {type: 'code', weight: 'bold'}, () => String(item.key))},
  {key: 'className', header: 'Class', width: pixel(200), renderCell: (item: Record<string, unknown>) => h(Text, {type: 'code', color: 'secondary'}, () => `.${String(item.className)}`)},
  {key: 'dataAttrs', header: 'Data attributes', width: pixel(220), renderCell: (item: Record<string, unknown>) => {
    const rows = item.dataAttrs as string[];
    return rows.length ? h(Text, {type: 'code', color: 'secondary'}, () => rows.map(attr => `[${attr}]`).join(', ')) : h(Text, {color: 'secondary'}, () => '—');
  }},
  {key: 'props', header: 'Props', renderCell: (item: Record<string, unknown>) => {
    const rows = item.props as string[];
    return rows.length ? h(Text, {type: 'code', color: 'secondary'}, () => rows.join(', ')) : h(Text, {color: 'secondary'}, () => '—');
  }},
  {key: 'states', header: 'States', renderCell: (item: Record<string, unknown>) => {
    const rows = item.states as string[];
    return rows.length ? h(Text, {type: 'code', color: 'secondary'}, () => rows.join(', ')) : h(Text, {color: 'secondary'}, () => '—');
  }},
];
const variableData = computed(() => vars.value.map(variable => ({...variable})) as Record<string, unknown>[]);
function listValue(value: unknown): string[] {
  return Array.isArray(value) ? value as string[] : [];
}
const variableColumns = [
  {key: 'name', header: 'Variable', width: pixel(240), renderCell: (item: Record<string, unknown>) => h(Text, {type: 'code', weight: 'bold'}, () => `--${String((item as unknown as ComponentVar).name).replace(/^--/, '')}`)},
  {key: 'default', header: 'Default', width: pixel(220), renderCell: (item: Record<string, unknown>) => h(Text, {type: 'code', color: 'secondary'}, () => String(item.default))},
  {key: 'description', header: 'Description', renderCell: (item: Record<string, unknown>) => h(Text, {color: 'secondary'}, () => String(item.description ?? '—'))},
];
</script>

<template>
  <VStack :gap="8" class="cd-theming">
    <Banner
      status="warning"
      title="Experimental"
      description="The theming API is experimental and not yet guaranteed — targets, keys, and CSS variables may change while we harden the theme system." />
    <Text type="large">
      Restyle this component with a <Text type="code">defineTheme</Text>
      config. Target the component through the keys below, or override the
      CSS variables it exposes.
    </Text>
    <VStack v-if="targets.length" :gap="3">
      <Heading :level="2">Theme targets</Heading>
      <Text type="body" color="secondary">
        Each target is a key in the <Text type="code">components</Text> map
        of <Text type="code">defineTheme</Text>. Scope styles to a prop or
        state with a <Text type="code">prop:value</Text> or state key; use
        <Text type="code">base</Text> for all instances.
      </Text>
      <Card variant="default" :padding="0" class="cd-desktop-only">
        <Table :data="targetData" :columns="targetColumns" density="spacious" dividers="rows" vertical-align="top" />
      </Card>
      <Card variant="default" :padding="0" class="cd-mobile-only">
        <template v-for="row in targetData" :key="String(row.key)">
          <Divider />
          <VStack :gap="1" class="cd-target-mobile-row">
            <Text type="code" weight="bold">{{ row.key }}</Text>
            <Text type="code" color="secondary">.{{ row.className }}</Text>
            <Text v-if="listValue(row.dataAttrs).length" type="supporting" color="secondary">Data attrs: {{ listValue(row.dataAttrs).map(attr => `[${attr}]`).join(', ') }}</Text>
            <Text v-if="listValue(row.props).length" type="supporting" color="secondary">Props: {{ listValue(row.props).join(', ') }}</Text>
            <Text v-if="listValue(row.states).length" type="supporting" color="secondary">States: {{ listValue(row.states).join(', ') }}</Text>
          </VStack>
        </template>
      </Card>
      <CodeExampleBlock :code="buildDefineThemeExample()" language="ts" width="100%" has-copy-button is-wrapped />
    </VStack>
    <VStack v-if="vars.length" :gap="3">
      <Heading :level="2">Themeable CSS variables</Heading>
      <Text type="body" color="secondary">
        Additional custom properties this component reads. Override them in
        a <Text type="code">base</Text> block of the component's
        <Text type="code">defineTheme</Text> config.
      </Text>
      <Card variant="default" :padding="0">
        <Table :data="variableData" :columns="variableColumns" density="spacious" dividers="rows" vertical-align="top" />
      </Card>
    </VStack>
  </VStack>
</template>

<style scoped>
.cd-theming { width: 100%; padding-block-start: 16px; }
.cd-mobile-only { display: none; }
.cd-target-mobile-row { padding-block: var(--spacing-2); padding-inline: var(--spacing-3); }
@media (max-width: 768px) {
  .cd-desktop-only { display: none; }
  .cd-mobile-only { display: block; }
}
</style>
