<script setup lang="ts">
import {computed, h} from 'vue';
import {Card} from '@syntrofic/core/Card';
import {Link} from '@syntrofic/core/Link';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Table, proportional} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import type {AccessibilityRequirement} from '../../data/componentLibrary';

const props = defineProps<{
  componentName: string;
  requirements?: AccessibilityRequirement[];
}>();

const CATEGORY_ORDER = ['Color contrast', 'Keyboard', 'Semantics', 'Content', 'General'];
const WCAG_REFERENCES = {
  '1.4.3': {label: 'WCAG 1.4.3: Contrast (Minimum)', href: 'https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html'},
  '1.4.11': {label: 'WCAG 1.4.11: Non-text Contrast', href: 'https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html'},
} as const;
function referencesFor(criterion: string) {
  return Object.entries(WCAG_REFERENCES).filter(([number]) => criterion.includes(number)).map(([, reference]) => reference);
}
const groups = computed(() => {
  const grouped = new Map<string, AccessibilityRequirement[]>();
  for (const requirement of props.requirements ?? []) {
    const category = requirement.category ?? 'General';
    grouped.set(category, [...(grouped.get(category) ?? []), requirement]);
  }
  return [...grouped.entries()].sort(([a], [b]) => CATEGORY_ORDER.indexOf(a) - CATEGORY_ORDER.indexOf(b));
});
function tableData(items: AccessibilityRequirement[]) {
  return items.map(item => ({
    name: item.name,
    criterion: item.criterion ?? '—',
    requirement: item.requirement ?? '—',
    states: item.states ?? [],
    description: item.description,
  })) as Record<string, unknown>[];
}
const columns = [
  {key: 'name', header: 'Requirement', width: proportional(1.2, {minWidth: 0}), renderCell: (item: Record<string, unknown>) => h(Text, {weight: 'bold'}, () => String(item.name))},
  {key: 'requirement', header: 'Ratio', width: proportional(1, {minWidth: 0}), renderCell: (item: Record<string, unknown>) => h(Text, {}, () => String(item.requirement))},
  {key: 'states', header: 'Applies to', width: proportional(1.1, {minWidth: 0}), renderCell: (item: Record<string, unknown>) => h(Text, {color: 'secondary'}, () => (item.states as string[]).length ? (item.states as string[]).join(', ') : '—')},
  {key: 'description', header: 'Guidance', width: proportional(4.5, {minWidth: 0}), renderCell: (item: Record<string, unknown>) => h(VStack, {gap: 2}, () => [
    h(Text, {}, () => String(item.description)),
    referencesFor(String(item.criterion)).length ? h(HStack, {gap: 3, wrap: 'wrap'}, () => referencesFor(String(item.criterion)).map(reference => h(Link, {
      href: reference.href,
      type: 'supporting',
      color: 'secondary',
      hasUnderline: true,
      target: '_blank',
    }, () => reference.label))) : null,
  ])},
];
</script>

<template>
  <VStack :gap="8" class="cd-accessibility">
    <VStack v-for="[category, items] in groups" :key="category" :gap="6">
      <VStack :gap="3">
        <Heading :level="2" type="display-3">{{ category }}</Heading>
        <Text v-if="category === 'Color contrast'" color="secondary" weight="normal">
          Components must meet WCAG 2.2 Level AA across variants, states, and themes. Measure foreground and background colors as they appear together on screen.
        </Text>
        <Card variant="default" :padding="0">
          <Table :data="tableData(items)" :columns="columns" density="spacious" dividers="rows" vertical-align="top" />
        </Card>
      </VStack>
    </VStack>
  </VStack>
</template>

<style scoped>
.cd-accessibility {
  width: 100%;
  padding-block-start: 16px;
}
</style>
