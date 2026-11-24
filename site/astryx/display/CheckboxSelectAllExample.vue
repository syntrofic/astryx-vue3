<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { computed, ref } from 'vue'
import { SCheckbox, SCheckboxGroup } from '../../../src'

const documents = [
  { id: 'transactions', label: 'Transaction history' },
  { id: 'statements', label: 'Account statements' },
  { id: 'tax', label: 'Tax documents' },
  { id: 'invoices', label: 'Invoices' },
]
const options = documents.map(document => document.id)
const selected = ref<readonly string[]>(['transactions'])
const all = computed({
  get: () => selected.value.length === options.length,
  set: checked => { selected.value = checked ? [...options] : [] },
})
const mixed = computed(() => selected.value.length > 0 && !all.value)
</script>

<template>
  <fieldset class="astryx-export-checkboxes">
    <legend>Include in export</legend>
    <SCheckbox v-model="all" :indeterminate="mixed" label="Select all" />
    <SCheckboxGroup v-model="selected" label="Documents" hide-label dividers>
      <SCheckbox v-for="document in documents" :key="document.id" :label="document.label" :value="document.id" />
    </SCheckboxGroup>
  </fieldset>
</template>

<style scoped>
.astryx-export-checkboxes { min-inline-size: 0; padding: 0; margin: 0; border: 0; }
.astryx-export-checkboxes > legend { margin-block-end: var(--sy-astryx-spacing-1); font-weight: var(--sy-astryx-font-weight-medium); }
</style>
