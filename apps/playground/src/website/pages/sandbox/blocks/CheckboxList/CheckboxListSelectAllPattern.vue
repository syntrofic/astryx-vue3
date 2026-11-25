<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {CheckboxList, CheckboxListItem} from '@syntrofic/core';
import {computed, ref} from 'vue';

const documents = [
  {id: 'transactions', label: 'Transaction history'},
  {id: 'statements', label: 'Account statements'},
  {id: 'tax', label: 'Tax documents'},
  {id: 'invoices', label: 'Invoices'},
];
const selected = ref(['transactions']);
const allIds = documents.map(document => document.id);
const selectAllState = computed(() => allIds.every(id => selected.value.includes(id)) ? true : selected.value.length === 0 ? false : 'indeterminate');
function setSelected(id: string, checked: boolean) {
  selected.value = checked ? [...selected.value, id] : selected.value.filter(value => value !== id);
}
</script>

<template>
  <CheckboxList label="Include in export" has-dividers>
    <CheckboxListItem label="Select all" :is-checked="selectAllState" :on-check="checked => selected = checked ? [...allIds] : []" />
    <CheckboxListItem v-for="{id, label} in documents" :key="id" :label="label" :is-checked="selected.includes(id)"
      :on-check="checked => setSelected(id, checked)" />
  </CheckboxList>
</template>
