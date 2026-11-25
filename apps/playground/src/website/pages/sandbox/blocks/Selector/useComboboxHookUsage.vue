<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {computed, ref, useId} from 'vue';
import {Card, Item, Text, TextInput, VStack, useAnnounce, useCombobox} from '@syntrofic/core';

const teammates = [
  {value: 'ada', label: 'Ada Lovelace'},
  {value: 'alan', label: 'Alan Turing'},
  {value: 'grace', label: 'Grace Hopper (away)', disabled: true},
  {value: 'katherine', label: 'Katherine Johnson'},
  {value: 'margaret', label: 'Margaret Hamilton'},
];
const matching = (query: string) => teammates.filter(item => item.label.toLowerCase().includes(query.trim().toLowerCase()));
const listboxId = useId();
const announce = useAnnounce({hasReplace: true});
const query = ref('');
const isOpen = ref(false);
const assignee = ref<string>();
const options = computed(() => matching(query.value));
const combobox = useCombobox({
  getSelectableItems: () => options.value,
  getValue: () => assignee.value,
  getIsOpen: () => isOpen.value,
  hasSearch: true,
  onOpen: () => { isOpen.value = true; },
  onClose: () => { isOpen.value = false; },
  onSelect: value => { assignee.value = value; query.value = ''; },
  listboxId,
});
const active = combobox.highlightedIndex;
const assigneeLabel = computed(() => teammates.find(item => item.value === assignee.value)?.label);
function change(next: string) {
  const changed = next.trim() !== query.value.trim();
  query.value = next;
  isOpen.value = true;
  combobox.setHighlightedIndex(options.value.findIndex(item => !item.disabled));
  const count = options.value.length;
  if (changed) announce(count === 0 ? 'No one matches' : count === 1 ? '1 teammate' : `${count} teammates`);
}
function close() {
  isOpen.value = false;
  combobox.setHighlightedIndex(-1);
}
</script>

<template>
  <Card :width="320" :padding="4">
    <VStack :gap="2">
      <TextInput label="Assign to" :value="query" role="combobox" aria-autocomplete="list"
        :aria-expanded="isOpen" :aria-controls="isOpen && options.length ? listboxId : undefined"
        :aria-activedescendant="isOpen && options[active] ? combobox.getItemId(active) : undefined"
        @update:value="change" @blur="close" @keydown="combobox.onKeyDown" />
      <VStack v-if="isOpen && options.length" as="ul" :gap="0" :id="listboxId" role="listbox" aria-label="Teammates">
        <Item v-for="(item, index) in options" :key="item.value" as="li" density="compact"
          :id="combobox.getItemId(index)" role="option" :label="item.label" :is-highlighted="index === active"
          :is-selected="index === active" :is-disabled="item.disabled" @mousedown.prevent
          @click="combobox.onItemSelect(item)" @mousemove="combobox.onItemMouseEnter(item, index)" />
      </VStack>
      <Text v-if="isOpen && !options.length" type="supporting">No one matches</Text>
      <Text type="supporting">{{ assigneeLabel == null ? 'Unassigned' : `Assigned to ${assigneeLabel}` }}</Text>
    </VStack>
  </Card>
</template>
