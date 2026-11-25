<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {computed, ref, useId, useTemplateRef} from 'vue';
import {Card, HStack, Icon, Item, TextInput, Token, VStack, isImeKeyEvent, useAnnounce, useMultiCombobox} from '@syntrofic/core';
import CheckIcon from './MultiSelectorBlockCheckIcon.vue';

const labels = [
  {value: 'bug', label: 'Bug'},
  {value: 'docs', label: 'Documentation'},
  {value: 'a11y', label: 'Accessibility'},
  {value: 'perf', label: 'Performance'},
  {value: 'good-first-issue', label: 'Good first issue'},
];
const listboxId = useId();
const input = useTemplateRef<InstanceType<typeof TextInput>>('input');
const query = ref('');
const isOpen = ref(false);
const selected = ref(['bug']);
const matches = computed(() => labels.filter(item => item.label.toLowerCase().includes(query.value.trim().toLowerCase())));
const announce = useAnnounce({hasReplace: true});
function toggle(value: string) {
  selected.value = selected.value.includes(value) ? selected.value.filter(item => item !== value) : [...selected.value, value];
}
function remove(value: string) {
  toggle(value);
  input.value?.focus();
}
const combobox = useMultiCombobox({
  selectableItems: matches, isOpen, hasSearch: true,
  onOpen: () => {
    if (matches.value.length === 0) return false;
    isOpen.value = true;
  },
  onClose: () => { isOpen.value = false; },
  onToggle: toggle,
  listboxId,
});
const {activeDescendantId, highlightedIndex} = combobox;
function change(next: string) {
  const changed = next.trim() !== query.value.trim();
  query.value = next;
  isOpen.value = true;
  const count = matches.value.length;
  combobox.setHighlightedIndex(count > 0 ? 0 : -1);
  if (changed) announce(count === 0 ? 'No labels match' : count === 1 ? '1 label' : `${count} labels`);
}
function keydown(event: KeyboardEvent) {
  if (isImeKeyEvent(event) || ['Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) return;
  if (event.key === 'Enter' && activeDescendantId.value == null) return;
  combobox.onKeyDown(event);
}
function close() {
  isOpen.value = false;
  combobox.setHighlightedIndex(-1);
}
</script>

<template>
  <Card :width="360" :padding="4">
    <VStack :gap="2">
      <HStack :gap="1" wrap="wrap">
        <Token v-for="item in labels.filter(item => selected.includes(item.value))" :key="item.value"
          :label="item.label" :on-remove="() => remove(item.value)" />
      </HStack>
      <TextInput ref="input" label="Labels" placeholder="Filter labels" role="combobox" aria-autocomplete="list"
        :aria-expanded="isOpen" :aria-controls="isOpen ? listboxId : undefined" :aria-activedescendant="activeDescendantId"
        :value="query" @update:value="change" @click="combobox.onTriggerClick" @keydown="keydown" @blur="close" />
      <VStack v-if="isOpen" as="ul" :gap="0" :id="listboxId" role="listbox" aria-label="Labels"
        aria-multiselectable="true" @mousedown.prevent>
        <Item v-for="(item, index) in matches" :key="item.value" as="li" :id="combobox.getItemId(index)" role="option"
          :aria-checked="selected.includes(item.value)" density="compact" :label="item.label" :is-highlighted="index === highlightedIndex"
          @click="toggle(item.value)" @mousemove="combobox.onItemMouseEnter(item, index)">
          <template v-if="selected.includes(item.value)" #endContent><Icon :icon="CheckIcon" size="sm" /></template>
        </Item>
      </VStack>
    </VStack>
  </Card>
</template>
