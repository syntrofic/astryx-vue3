<script setup lang="ts">
import {computed, h, ref, shallowRef, type VNodeChild} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Icon} from '@syntrofic/core/Icon';
import {Layout, LayoutContent, LayoutHeader} from '@syntrofic/core/Layout';
import {ProgressBar} from '@syntrofic/core/ProgressBar';
import {HStack, StackItem} from '@syntrofic/core/Stack';
import {Switch} from '@syntrofic/core/Switch';
import {Table, pixel, proportional, useTableGroupedRows, useTableStickyColumns, type TableColumn, type TablePlugin} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import {Tooltip} from '@syntrofic/core/Tooltip';
import {settingsIcons} from '../shared/settingsIcons';
import ComparisonModelHeader from './ComparisonModelHeader.vue';
import ComparisonUptime from './ComparisonUptime.vue';
import {
  CELL_CONTENT_HEIGHT, DEFAULT_SLOTS, GROUP_ORDER, MIN_SLOTS, MODALITY_LABEL, MODALITY_ORDER,
  MODELS, MODEL_BY_ID, MODEL_COLUMN_MIN_WIDTH, SPEC_COLUMN_WIDTH, SPEC_ROWS,
  decimal, whole, type Modality, type Model, type SpecRow,
} from './comparisonData';

const slots = ref([...DEFAULT_SLOTS]);
const highlight = ref(true);
const collapsed = shallowRef(new Set<string>());
const models = computed(() => slots.value.map(id => MODEL_BY_ID.get(id)).filter((model): model is Model => !!model));
const nextModel = computed(() => MODELS.find(model => !slots.value.includes(model.id)));
const sticky = useTableStickyColumns<SpecRow>({startKeys: ['spec']});
const modalityIcons = {
  text: settingsIcons.DocumentIcon, image: settingsIcons.PaintBrushIcon,
  audio: settingsIcons.AudioIcon, video: settingsIcons.DesktopIcon, document: settingsIcons.DocumentSearchIcon,
};

function addModel(): void {
  if (nextModel.value) slots.value = [...slots.value, nextModel.value.id];
}
function selectModel(index: number, id: string | null): void {
  if (id == null) {
    if (slots.value.length > MIN_SLOTS) slots.value = slots.value.filter((_item, slot) => slot !== index);
  } else if (!slots.value.includes(id) || slots.value[index] === id) {
    slots.value = slots.value.map((model, slot) => slot === index ? id : model);
  }
}
function toggleGroup(key: string): void {
  const next = new Set(collapsed.value);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  collapsed.value = next;
}
const bestByRow = computed(() => {
  const best = new Map<string, number>();
  for (const row of SPEC_ROWS) {
    if (!row.better) continue;
    const values = models.value.map(row.get).filter((value): value is number => typeof value === 'number');
    if (values.length) best.set(row.id, row.better === 'higher' ? Math.max(...values) : Math.min(...values));
  }
  return best;
});

function rowBox(children: VNodeChild[], best = false, left = false) {
  return h(HStack, {
    gap: 1, vAlign: 'center', hAlign: left ? 'start' : 'end',
    height: CELL_CONTENT_HEIGHT, class: best ? 'comparison-best' : undefined,
  }, () => children);
}
function number(value: string, best = false) {
  return h(Text, {type: 'large', hasTabularNumbers: true, weight: best ? 'semibold' : 'normal'}, () => value);
}
function modalities(supported: Modality[]) {
  const description = MODALITY_ORDER.map(key => `${MODALITY_LABEL[key]}: ${supported.includes(key) ? 'supported' : 'not supported'}`).join(', ');
  return h(Tooltip, {content: description, hasHoverIndication: false}, () =>
    h('span', {tabindex: 0, class: 'comparison-modalities', 'aria-label': description},
      MODALITY_ORDER.map(key => h(Icon, {
        icon: modalityIcons[key] ?? 'info', size: 'md',
        color: supported.includes(key) ? 'primary' : 'disabled',
      }))));
}

function renderValue(row: SpecRow, model: Model): VNodeChild {
  if (row.id === 'input-modalities') return modalities(model.inputModalities);
  if (row.id === 'output-modalities') return modalities(model.outputModalities);
  if (row.id === 'usage') return h(ComparisonUptime, {modelId: model.id});
  const value = row.get(model);
  if (typeof value === 'boolean') {
    return rowBox([h(Icon, {
      icon: value ? 'success' : 'error', color: value ? 'success' : 'error', size: 'md',
      label: value ? 'Supported' : 'Not supported',
    })]);
  }
  if (typeof value === 'string') return rowBox([number(value)]);
  const best = highlight.value && bestByRow.value.get(row.id) === value;
  if (row.isScore) {
    return rowBox([
      h(StackItem, {size: 'fill'}, () => h(ProgressBar, {value, label: row.label, variant: best ? 'accent' : 'neutral'})),
      number(decimal.format(value), best),
    ], best);
  }
  return rowBox([
    number(row.format?.(value) ?? whole.format(value), best),
    row.unit ? h(Text, {type: 'large', weight: 'normal', color: best ? 'primary' : 'secondary'}, () => row.unit) : null,
  ], best);
}

const columns = computed(() => {
  const specs: TableColumn<SpecRow>[] = [
    {key: 'spec', header: 'Models', width: pixel(SPEC_COLUMN_WIDTH),
      renderCell: row => rowBox([h(Text, {type: 'label', color: 'secondary'}, () => row.label)], false, true)},
    ...models.value.map<TableColumn<SpecRow>>((model, index) => ({
      key: `slot-${index}`, width: proportional(1, {minWidth: MODEL_COLUMN_MIN_WIDTH}), align: 'end',
      header: h(ComparisonModelHeader, {
        index, modelId: model.id, taken: slots.value, canRemove: slots.value.length > MIN_SLOTS,
        onChange: (id: string | null) => selectModel(index, id),
      }),
      renderCell: row => renderValue(row, model),
    })),
  ];
  return specs as unknown as TableColumn[];
});
const grouped = computed(() => useTableGroupedRows<SpecRow>({
  data: SPEC_ROWS, groupBy: row => row.group, groupOrder: GROUP_ORDER,
  collapsedGroups: collapsed.value, onToggleGroup: toggleGroup, getRowKey: row => row.id,
  renderGroupHeader: key => h(HStack, {gap: 2, vAlign: 'center', class: 'comparison-group'},
    () => h(Heading, {level: 3, accessibilityLevel: 2}, () => key)),
}));
const plugins = computed(() => ({grouped: grouped.value.plugin, sticky}) as unknown as Record<string, TablePlugin>);
const rowId = (row: Record<string, unknown>) => grouped.value.idKey(row as SpecRow);

const AddIcon = () => h('svg', {viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true'}, [
  h('path', {d: 'M12 5v14M5 12h14', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round'}),
]);
</script>
<template>
  <Layout height="auto" :content-width="1440">
    <template #header>
      <LayoutHeader :padding="4">
        <HStack :gap="3" v-align="center" wrap="wrap">
          <StackItem size="fill"><Heading :level="1">Compare models</Heading></StackItem>
          <Switch label="Highlight best" size="sm" v-model:value="highlight" />
          <Button label="Add model" variant="secondary" :icon="AddIcon" :is-disabled="!nextModel" @click="addModel" />
        </HStack>
      </LayoutHeader>
    </template>
    <template #content>
      <LayoutContent role="main" :padding="4">
        <Card :padding="5" class="comparison-frame">
          <Table :data="grouped.data" :columns="columns" :id-key="rowId" :plugins="plugins"
            density="spacious" dividers="grid" />
        </Card>
      </LayoutContent>
    </template>
  </Layout>
</template>
<style>
.comparison-frame { width: 100%; max-width: 100%; min-width: 0; }
.comparison-modalities { display: inline-flex; align-items: center; gap: var(--spacing-2); }
.comparison-group { position: sticky; inset-inline-start: var(--spacing-6); width: fit-content; }
.comparison-best {
  box-sizing: content-box;
  background: var(--color-background-blue);
  margin-block: calc(-1 * var(--spacing-3));
  margin-inline: calc(-1 * var(--spacing-4));
  padding-block: var(--spacing-3);
  padding-inline: var(--spacing-4);
}
</style>
