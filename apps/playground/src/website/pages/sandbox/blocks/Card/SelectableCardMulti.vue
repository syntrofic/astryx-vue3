<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {shallowRef} from 'vue';
import {Grid} from '@syntrofic/core/Grid';
import {SelectableCard} from '@syntrofic/core/SelectableCard';
import {Text} from '@syntrofic/core/Text';

const tags = [
  {id: 'react', name: 'React', variant: 'blue'},
  {id: 'typescript', name: 'TypeScript', variant: 'cyan'},
  {id: 'node', name: 'Node.js', variant: 'green'},
  {id: 'python', name: 'Python', variant: 'yellow'},
  {id: 'rust', name: 'Rust', variant: 'orange'},
  {id: 'go', name: 'Go', variant: 'teal'},
] as const;
const selected = shallowRef(new Set(['react', 'typescript']));

function change(id: string, isSelected: boolean) {
  const next = new Set(selected.value);
  if (isSelected) next.add(id);
  else next.delete(id);
  selected.value = next;
}
</script>

<template>
  <Grid :columns="3" :gap="2" :width="400" max-width="100%">
    <SelectableCard v-for="tag in tags" :key="tag.id" :label="tag.name" :variant="tag.variant"
      :is-selected="selected.has(tag.id)" @change="change(tag.id, $event)">
      <Text type="body" weight="bold">{{ tag.name }}</Text>
    </SelectableCard>
  </Grid>
</template>
