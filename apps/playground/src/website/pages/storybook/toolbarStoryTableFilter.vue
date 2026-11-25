<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {computed, defineComponent, h, ref, type PropType} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {CheckboxList, CheckboxListItem} from '@syntrofic/core/CheckboxList';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {Icon} from '@syntrofic/core/Icon';
import {HStack, Stack, StackItem, VStack} from '@syntrofic/core/Layout';
import {Link} from '@syntrofic/core/Link';
import {OverflowList} from '@syntrofic/core/OverflowList';
import {Popover} from '@syntrofic/core/Popover';
import {Section} from '@syntrofic/core/Section';
import {Selector} from '@syntrofic/core/Selector';
import {Table, pixel, proportional} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {Toolbar} from '@syntrofic/core/Toolbar';

const jobs = [
  {id: 'SJ-2136', job: 'VAV zones not cooling', customer: 'Northgate Dental', status: 'In progress', priority: 'High'},
  {id: 'SJ-2135', job: 'Exhaust fan noise', customer: 'Riverside Club', status: 'On hold', priority: 'Normal'},
  {id: 'SJ-2134', job: 'Humidifier board fault', customer: 'Summit Medical', status: 'Overdue', priority: 'High'},
  {id: 'SJ-2133', job: 'Economizer stuck shut', customer: 'Northgate Dental', status: 'Scheduled', priority: 'Normal'},
  {id: 'SJ-2101', job: 'Contactor replacement', customer: 'Harborview Hotel', status: 'Completed', priority: 'Low'},
];
type FieldKey = 'status' | 'priority' | 'customer';
interface Field {key: FieldKey; label: string; options: string[]}
const fields: Field[] = [
  {key: 'status', label: 'Status', options: ['Scheduled', 'In progress', 'On hold', 'Overdue', 'Completed']},
  {key: 'priority', label: 'Priority', options: ['High', 'Normal', 'Low']},
  {key: 'customer', label: 'Customer', options: ['Northgate Dental', 'Riverside Club', 'Summit Medical', 'Harborview Hotel']},
];
const columns = [
  {key: 'job', header: 'Job', width: proportional(2)},
  {key: 'customer', header: 'Customer', width: proportional(2)},
  {key: 'status', header: 'Status', width: pixel(110)},
  {key: 'priority', header: 'Priority', width: pixel(90)},
];
const readoutReserve = '116px';
const toolbarRow = {flexGrow: 1, minWidth: 0};
const searchSlot = {flexShrink: 1, minWidth: '120px', width: '120px'};
const clauseSlot = {
  display: 'flex', alignItems: 'center', minWidth: 0, overflow: 'hidden', containerType: 'inline-size',
  paddingInlineEnd: readoutReserve,
} as const;
const clauseList = {flexGrow: 0, flexShrink: 0, width: 'max-content', maxWidth: '100%'};
const readout = {flexShrink: 0, whiteSpace: 'nowrap', marginInlineStart: '8px', marginInlineEnd: '-' + readoutReserve} as const;
const chip = {
  borderWidth: 'var(--border-width)', borderStyle: 'solid', borderColor: 'var(--color-border-emphasized)',
  borderRadius: 'var(--radius-element)', backgroundColor: 'var(--color-background-surface)',
} as const;
const searchIcon = () => h(Icon, {icon: 'search', size: 'sm', color: 'secondary'});
const columnIcon = () => h(Icon, {icon: 'viewColumns', size: 'sm', color: 'secondary'});
const search = ref('');
const clauses = ref<Partial<Record<FieldKey, string | null>>>({});
const columnKeys = ref(columns.map(column => column.key));
const hasFilters = computed(() => search.value !== '' || Object.values(clauses.value).some(value => value != null));
const results = computed(() => {
  const query = search.value.trim().toLowerCase();
  return jobs.filter(row => (!query || (row.job + ' ' + row.customer).toLowerCase().includes(query)) &&
    fields.every(field => clauses.value[field.key] == null || row[field.key] === clauses.value[field.key]));
});
function clear() {
  search.value = '';
  clauses.value = {};
}
const ClauseSelect = defineComponent({
  props: {field: {type: Object as PropType<Field>, required: true}},
  setup(props) {
    return () => {
      const {key, label, options} = props.field;
      const value = clauses.value[key] ?? null;
      return h(Selector, {label: label + ' filter', isLabelHidden: true, placeholder: label, size: 'sm',
        hasClear: true, options, value,
        controlXstyle: value == null ? undefined : {backgroundColor: 'var(--color-overlay-pressed)'},
        onChange: (next: string | null) => { clauses.value[key] = next; },
        renderValue: option => label + ' is ' + (option.label ?? option.value),
      });
    };
  },
});
</script>

<template>
  <Section variant="transparent" :padding="2" width="100%" height="100%">
    <Toolbar label="Job filters" size="sm" :dividers="['bottom']">
      <template #start>
        <HStack :gap="2" v-align="center" wrap="nowrap" :xstyle="toolbarRow">
          <StackItem :xstyle="searchSlot">
            <TextInput v-model:value="search" label="Search jobs" is-label-hidden placeholder="Search" size="sm" width="100%" :start-icon="searchIcon()" has-clear />
          </StackItem>
          <StackItem size="fill" :xstyle="clauseSlot">
            <OverflowList behavior="observeParent" :gap="2" :xstyle="clauseList" :min-visible-items="0">
              <ClauseSelect v-for="field in fields" :key="field.key" :field="field" />
              <template #overflow="{items}">
                <Popover placement="below" alignment="start" :width="240" :label="items.length + ' more filters'">
                  <Button :label="'+' + items.length" :tooltip="items.length + ' more filters'" variant="ghost" size="sm" :xstyle="chip" />
                  <template #content>
                    <VStack :gap="2">
                      <Stack v-for="{index} in items" :key="index" direction="vertical">
                        <ClauseSelect v-if="fields[index]" :field="fields[index]" />
                      </Stack>
                    </VStack>
                  </template>
                </Popover>
              </template>
            </OverflowList>
            <HStack :gap="2" v-align="center" wrap="nowrap" :xstyle="readout">
              <Text type="supporting" color="secondary">{{ results.length }} of {{ jobs.length }}</Text>
              <template v-if="hasFilters">
                <Text type="supporting" color="secondary">•</Text>
                <Link type="supporting" @click="clear">Clear all</Link>
              </template>
            </HStack>
          </StackItem>
          <Popover placement="below" alignment="end" label="View options">
            <Button label="View options" tooltip="View options" is-icon-only variant="ghost" size="sm" :icon="columnIcon()" />
            <template #content>
              <VStack :gap="3" :xstyle="{width: '320px'}">
                <Heading :level="3">Columns</Heading>
                <CheckboxList v-model:value="columnKeys" label="Displayed columns" is-label-hidden density="compact">
                  <CheckboxListItem v-for="column in columns" :key="column.key" :value="column.key" :label="column.header" />
                </CheckboxList>
              </VStack>
            </template>
          </Popover>
        </HStack>
      </template>
    </Toolbar>
    <EmptyState v-if="results.length === 0" is-compact title="No jobs match these filters">
      <template #actions><Button label="Clear all" size="sm" @click="clear" /></template>
    </EmptyState>
    <Table v-else id-key="id" density="compact" text-overflow="truncate"
      :columns="columns.filter(column => columnKeys.includes(column.key))" :data="results" />
  </Section>
</template>
