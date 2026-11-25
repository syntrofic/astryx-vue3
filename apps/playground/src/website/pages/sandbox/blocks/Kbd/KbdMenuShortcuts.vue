<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Card} from '@syntrofic/core/Card';
import {Kbd} from '@syntrofic/core/Kbd';
import {List, ListItem} from '@syntrofic/core/List';

const items = [
  {label: 'Cut', keys: 'mod+x'}, {label: 'Copy', keys: 'mod+c'}, {label: 'Paste', keys: 'mod+v'},
  {label: 'Undo', keys: 'mod+z'}, {label: 'Redo', keys: 'mod+shift+z'},
];
</script>

<template>
  <Card :padding="0">
    <List density="compact">
      <ListItem v-for="item in items" :key="item.label" :label="item.label">
        <template #end><Kbd :keys="item.keys" /></template>
      </ListItem>
    </List>
  </Card>
</template>
