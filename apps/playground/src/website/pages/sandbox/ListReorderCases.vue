<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, defineAsyncComponent, ref} from 'vue';
import {createReorderable} from '@syntrofic/core';
import {Card} from '@syntrofic/core/Card';
import {Link} from '@syntrofic/core/Link';
import {List, ListItem} from '@syntrofic/core/List';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {createSwipe} from '@syntrofic/core/Swipe';
import {Heading, Text} from '@syntrofic/core/Text';
import {LIST_REORDER_CASES, LIST_REORDER_CASE_LABELS, parseListReorderCase} from './listReorderCaseIds';

const props = defineProps<{caseId?: string}>();
const TransferList = defineAsyncComponent(() => import('@syntrofic/lab').then(module => module.TransferList));
const caseId = computed(() => parseListReorderCase(props.caseId ?? null));
const inCard = computed(() => caseId.value === 'list-in-a-card');
const rows = ref(['Inbox', 'Sent', 'Drafts', 'Archive', 'Spam', 'Trash', 'Receipts', 'Travel']);
const archived = ref(0);
const fieldOptions = Array.from({length: 12}, (_, index) => {
  const label = `Field ${String(index + 1).padStart(3, '0')}`;
  return {label, value: label};
});
const selectedFields = ref<readonly string[]>(fieldOptions.map(option => option.value));
function moveTo(items: readonly string[], key: string, to: number): string[] {
  const next = items.filter(item => item !== key);
  next.splice(to, 0, key);
  return next;
}
const reorderable = createReorderable({
  onReorder: ({key, to}) => {
    rows.value = moveTo(rows.value, String(key), to);
  },
});
const fieldsReorderable = createReorderable<string>({
  onReorder: ({key, to}) => {
    selectedFields.value = moveTo(selectedFields.value, key, to);
  },
});
const swipe = createSwipe({trailing: [{id: 'archive', label: 'Archive', onActivate: () => { archived.value += 1; }}]});
</script>

<template>
  <VStack :gap="4" :padding="4">
    <VStack :gap="1">
      <Heading :level="1">List reorder cases</Heading>
      <Text color="secondary">{{ LIST_REORDER_CASE_LABELS[caseId] }}</Text>
      <HStack as="nav" aria-label="Reorder cases" :gap="3" wrap="wrap">
        <Link v-for="item in LIST_REORDER_CASES" :key="item" :href="`#/sandbox/pages/list-reorder-cases?case=${item}`"
          :aria-current="item === caseId ? 'page' : undefined">{{ item }}</Link>
      </HStack>
    </VStack>
    <TransferList v-if="caseId === 'transfer-list'" label="Fields" description="Reorder the shown fields."
      :options="fieldOptions" :value="selectedFields" :reorderable="fieldsReorderable"
      selected-label="Shown fields" available-label="Hidden fields" @change="value => { selectedFields = value; }" />
    <component :is="inCard ? Card : 'div'" v-else>
      <List has-dividers :reorderable="reorderable">
        <ListItem v-for="label in rows" :key="label" :item-key="label" :label="label"
          :description="inCard ? `Archive swipes: ${archived}` : undefined" :swipe="inCard ? swipe : undefined" />
      </List>
    </component>
    <VStack :gap="2"><Text v-for="row in 40" :key="row" color="secondary">Row {{ row }}</Text></VStack>
  </VStack>
</template>
