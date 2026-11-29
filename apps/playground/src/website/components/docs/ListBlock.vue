<script setup lang="ts">
/**
 * 文档列表块 —— 移植上游 apps/docsite/src/components/docs/ListBlock.tsx。
 * ordered → decimal，unordered → disc，其余 → none；条目渲染行内 markdown。
 */
import {computed} from 'vue';
import {List, ListItem} from '@syntrofic/core/List';
import {InlineMarkdown} from './InlineMarkdown';

const props = withDefaults(defineProps<{
  items: string[];
  listStyle?: string;
}>(), {listStyle: undefined});

const resolvedListStyle = computed(() =>
  props.listStyle === 'ordered' ? 'decimal' : props.listStyle === 'unordered' ? 'disc' : 'none',
);
</script>

<template>
  <List density="compact" :list-style="resolvedListStyle" class="docs-list-block">
    <ListItem v-for="(item, i) in items" :key="i">
      <template #label><InlineMarkdown :text="item" /></template>
    </ListItem>
  </List>
</template>
