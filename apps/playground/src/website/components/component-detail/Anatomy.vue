<script setup lang="ts">
import {Fragment, h} from 'vue';
import {Card} from '@syntrofic/core/Card';
import {Section} from '@syntrofic/core/Section';
import {VStack} from '@syntrofic/core/Stack';
import {Table, pixel} from '@syntrofic/core/Table';
import {Heading} from '@syntrofic/core/Text';
import type {AnatomyElement} from '../../data/componentLibrary';
import MarkdownText from './MarkdownText.vue';

/**
 * Mirrors upstream `component-detail/Anatomy.tsx` + `anatomyHelpers.ts`:
 * a carded table whose Element column offers a break opportunity only after a
 * solidus, and whose required parts fold the flag into the description as a
 * bold `Required:` lead-in through markdown.
 */
const props = defineProps<{elements: AnatomyElement[]}>();

const REQUIRED_LEAD_IN = '**Required:**';

/** Split a part name where the browser is allowed to wrap it (after `/`). */
function anatomyNameSegments(name: string): string[] {
  return name.split(/(?<=\/)/);
}

function anatomyDescription(element: AnatomyElement): string {
  const description = element.description.trim();
  if (!element.required) return description;
  return description ? `${REQUIRED_LEAD_IN} ${description}` : REQUIRED_LEAD_IN;
}

const data = props.elements.map(element => ({
  name: element.name,
  description: anatomyDescription(element),
})) as Record<string, unknown>[];

const columns = [
  {
    key: 'name', header: 'Element', width: pixel(140),
    renderCell: (item: Record<string, unknown>) =>
      anatomyNameSegments(String(item.name)).map((segment, index) =>
        h(Fragment, {key: index}, [index > 0 ? h('wbr') : null, segment])),
  },
  {
    key: 'description', header: 'Description',
    renderCell: (item: Record<string, unknown>) => h(MarkdownText, {children: String(item.description)}),
  },
];
</script>

<template>
  <Section v-if="props.elements.length > 0">
    <VStack :gap="4">
      <Heading :level="2" type="display-3">Anatomy</Heading>
      <Card variant="default">
        <Table :data="data" :columns="columns" density="spacious" dividers="rows" />
      </Card>
    </VStack>
  </Section>
</template>
