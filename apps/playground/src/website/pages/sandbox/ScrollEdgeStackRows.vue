<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import {List, ListItem} from '@syntrofic/core/List';
import {useNavigationStack} from '@syntrofic/lab';

const props = defineProps<{title: string}>();
const sections: Record<string, string[]> = {
  Settings: ['General', 'Accessibility', 'Display'],
  General: ['About', 'Software Update', 'Storage'],
};
const rows = computed(() => sections[props.title] ?? []);
const navigation = useNavigationStack<string>();
</script>

<template>
  <List>
    <ListItem v-for="row in rows" :key="row" :label="row" :on-click="() => navigation.push(row)" />
    <ListItem v-if="rows.length === 0" label="Done" :on-click="navigation.popToRoot" />
  </List>
</template>
