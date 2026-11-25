<script setup lang="ts">
import {computed, h} from 'vue';
import {Button, type ButtonSize, type ButtonVariant} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Divider} from '@syntrofic/core/Divider';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {Icon} from '@syntrofic/core/Icon';
import {List, ListItem} from '@syntrofic/core/List';
import {Spinner} from '@syntrofic/core/Spinner';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Table, proportional, type TableColumn} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import {shellIcon} from '../shared/shellIcons';
import type {Block, Transaction} from './data';

const props = defineProps<{block: Block; selected: boolean}>();
const emit = defineEmits<{select: []}>();
const kind = computed(() => props.block.type);
const values = computed(() => props.block.props);
const transactions = computed(() => (values.value.items ?? []) as Transaction[]);
const cards = computed(() => (values.value.cards ?? []) as {title: string; description: string}[]);
const categoryIcons: Record<string, string> = {
  'Food & Drink': 'ShoppingBagIcon',
  Groceries: 'CartIcon',
  Income: 'CreditCardIcon',
  Transport: 'ConversationIcon',
  Entertainment: 'PlayIcon',
};
const columns: TableColumn<Transaction>[] = [
  {key: 'name', header: 'Transaction', width: proportional(3, {minWidth: 180}), renderCell: row => h(HStack, {gap: 3, vAlign: 'center'}, () => [
    h(Icon, {icon: shellIcon(categoryIcons[row.category] ?? 'SparklesIcon')}),
    h(VStack, {gap: 0}, () => [
      h(Text, {type: 'label', weight: 'semibold'}, () => row.name),
      h(Text, {type: 'supporting', color: 'secondary'}, () => row.category),
    ]),
  ])},
  {key: 'date', header: 'Date', width: proportional(2, {minWidth: 120}), renderCell: row =>
    h(Text, {type: 'body', color: 'secondary'}, () => row.date)},
  {key: 'amount', header: 'Amount', width: proportional(2, {minWidth: 120}), renderCell: row =>
    h(Text, {type: 'label', weight: 'semibold', hasTabularNumbers: true}, () => row.amount)},
  {key: 'actions', header: h(VisuallyHidden, () => 'Actions'), width: proportional(1, {minWidth: 60}), renderCell: () => h(Button, {label: 'More', icon: 'moreHorizontal', variant: 'ghost', size: 'sm', isIconOnly: true})},
];
const padding = computed(() => kind.value === 'cards' || kind.value === 'image' ||
  (kind.value === 'text' && !field('heading')) ? undefined : 6);
function field(name: string, fallback = '') {
  const value = values.value[name];
  return typeof value === 'string' && value ? value : fallback;
}
function keySelect(event: KeyboardEvent) {
  if (event.target === event.currentTarget) {
    event.preventDefault();
    emit('select');
  }
}
</script>

<template>
  <Card :padding="padding" class="editor-block" :class="{'editor-block--selected': selected}"
    tabindex="0" role="group" :aria-label="selected ? `${block.label}, selected` : block.label"
    @click="emit('select')" @keydown.enter="keySelect" @keydown.space="keySelect">
    <VStack v-if="kind === 'hero'" :gap="4" :h-align="field('alignment') === 'left' ? 'start' : field('alignment') === 'right' ? 'end' : 'center'">
      <Heading :level="2">{{ field('heading','Hero Heading') }}</Heading>
      <Text type="supporting" color="secondary">{{ field('subheading','Subtitle text goes here') }}</Text>
      <Button v-if="field('buttonLabel')" :label="field('buttonLabel')" />
    </VStack>
    <template v-else-if="kind === 'text'">
      <EmptyState v-if="field('heading')" :title="field('heading')" :description="field('description')">
        <template #icon><Spinner /></template>
        <template v-if="field('buttonLabel')" #actions><Button :label="field('buttonLabel')" variant="secondary" /></template>
      </EmptyState>
      <Text v-else type="body" class="editor-block__text">{{ typeof values.content === 'string' ? values.content : 'Text content goes here' }}</Text>
    </template>
    <EmptyState v-else-if="kind === 'image'" title="Image Block" description="Drop an image or enter a URL" is-compact>
      <template #icon><Icon icon="upload" /></template>
    </EmptyState>
    <HStack v-else-if="kind === 'button'" h-align="center">
      <Button :label="field('label','Button')" :variant="field('variant','primary') as ButtonVariant" :size="field('size','md') as ButtonSize" />
    </HStack>
    <VStack v-else-if="kind === 'features'" :gap="4">
      <HStack :gap="3" h-align="between" v-align="start">
        <VStack :gap="1">
          <Heading :level="3" :accessibility-level="2">{{ field('heading','Features') }}</Heading>
          <Text v-if="field('description')" type="supporting" color="secondary">{{ field('description') }}</Text>
        </VStack>
        <Button label="View All" variant="secondary" size="sm" />
      </HStack>
      <Table :data="transactions" :columns="columns" id-key="id" has-hover />
    </VStack>
    <VStack v-else-if="kind === 'cards'" :gap="4">
      <Heading :level="3" :accessibility-level="2">Cards</Heading>
      <Divider />
      <List density="balanced" :has-dividers="false">
        <ListItem v-for="(card, index) in cards" :key="index" :label="card.title" :description="card.description" />
      </List>
    </VStack>
    <HStack v-else :gap="4" v-align="start">
      <span class="editor-block__notice-icon"><Icon :icon="shellIcon('LockIcon')" color="secondary" /></span>
      <VStack :gap="1">
        <Text type="label" weight="semibold">{{ field('heading','Notice') }}</Text>
        <Text type="supporting" color="secondary">{{ field('description','Description text') }}</Text>
      </VStack>
    </HStack>
  </Card>
</template>

<style scoped>
.editor-block { cursor: pointer; }
.editor-block--selected { outline: 2px solid var(--color-border-blue); outline-offset: -2px; }
.editor-block__text { white-space: pre-wrap; overflow-wrap: anywhere; }
.editor-block__notice-icon {
  display: grid;
  place-items: center;
  flex: 0 0 40px;
  block-size: 40px;
  border-radius: 50%;
  background: var(--color-background-muted);
}
</style>
