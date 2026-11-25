<script setup lang="ts">
import {List, ListItem} from '@syntrofic/core/List';
import {Text} from '@syntrofic/core/Text';
import {MOTION_SECTIONS} from '../motionLabSections';
import {motionLabHref, sameMotionLabPage} from './motionLabNavigation';

defineProps<{docSlug: string}>();
const groups = [...new Set(MOTION_SECTIONS.map(page => page.group))].map(label => ({
  label, pages: MOTION_SECTIONS.filter(page => page.group === label),
}));
</script>

<template>
  <nav aria-label="Motion Lab pages" class="motion-lab-navigation">
    <div v-for="group in groups" :key="group.label">
      <Text type="supporting" color="secondary" weight="semibold" class="motion-lab-navigation__label">{{ group.label }}</Text>
      <List density="compact">
        <ListItem v-for="item in group.pages" :key="item.href" :label="item.title" :href="motionLabHref(item.href)"
          :is-selected="sameMotionLabPage(docSlug, item.href)" :aria-current="sameMotionLabPage(docSlug, item.href) ? 'page' : undefined" />
      </List>
    </div>
  </nav>
</template>

<style scoped>
.motion-lab-navigation { padding: 2px 0; }
.motion-lab-navigation__label { display: block; padding: 10px 10px 2px; }
.motion-lab-navigation > div:first-child .motion-lab-navigation__label { padding-block-start: 2px; }
</style>
