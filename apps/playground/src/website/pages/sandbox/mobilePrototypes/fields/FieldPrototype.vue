<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import ChoicePrototype from './ChoicePrototype.vue';
import DatePrototype from './DatePrototype.vue';
import FormPrototype from './FormPrototype.vue';

defineProps<{id: string; tablet?: boolean; alternate?: boolean}>();
</script>

<template>
  <DatePrototype
    v-if="id === 'dateinput' || id === 'datetimeinput' || id === 'daterangeinput'"
    :key="id"
    :id="id"
    :tablet="tablet" />
  <FormPrototype v-else-if="id === 'formlayout'" :tablet="tablet" />
  <ChoicePrototype v-else :key="id" :id="id" />
</template>
