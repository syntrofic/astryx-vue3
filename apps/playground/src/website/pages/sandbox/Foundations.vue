<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, ref} from 'vue';
import {Divider} from '@syntrofic/core/Divider';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import FoundationSection from './FoundationSection.vue';
import FoundationTokenTables from './FoundationTokenTables.vue';
import snapshot from './foundations.generated.json';

const topics = [
  {value: 'color', label: 'Color'}, {value: 'spacing', label: 'Spacing'},
  {value: 'typography', label: 'Typography'}, {value: 'elevation', label: 'Elevation'},
  {value: 'shape', label: 'Shape'}, {value: 'motion', label: 'Motion'},
] as const;
type Topic = typeof topics[number]['value'];
type SectionProps = InstanceType<typeof FoundationSection>['$props'];
type Section = {title: string; content: SectionProps['content']; previewType?: string};
type Foundation = {title: string; description: string; sections: Section[]; tokenCategory?: string};
const docs = snapshot as Record<Topic, Foundation>;
const topic = ref<Topic>('color');
const doc = computed(() => docs[topic.value]);
const category = computed(() => doc.value.tokenCategory ?? (topic.value === 'typography' ? 'typography' : undefined));
const sections = computed(() => {
  const overview: Section[] = [];
  const usage: Section[] = [];
  const practice: Section[] = [];
  for (const section of doc.value.sections) {
    if (section.previewType || section.content.some(block => block.type === 'table')) continue;
    const title = section.title.toLowerCase();
    if (title.includes('usage')) usage.push(section);
    else if (title.includes('best practice') || title.includes('guidance')) practice.push(section);
    else overview.push(section);
  }
  const first = overview[0];
  const introduction = {type: 'prose' as const, text: doc.value.description};
  if (first) overview[0] = {...first, content: [introduction, ...first.content]};
  else overview.push({title: 'Overview', content: [introduction]});
  return [overview, usage, practice].filter(group => group.length);
});
function setTopic(value: string): void {
  const next = topics.find(candidate => candidate.value === value);
  if (next) topic.value = next.value;
}
</script>

<template>
  <div class="sandbox-foundations">
    <div class="sandbox-foundations__bar">
      <HStack :gap="4" align="center" wrap="wrap">
        <Text type="label" color="secondary">Foundations</Text>
        <SegmentedControl :value="topic" :on-change="setTopic" label="Doc topic" size="sm">
          <SegmentedControlItem v-for="item in topics" :key="item.value" :value="item.value" :label="item.label" />
        </SegmentedControl>
      </HStack>
    </div>
    <VStack :key="topic" :gap="8" class="sandbox-foundations__content">
      <Text type="display-1" as="h1">{{ doc.title }}</Text>
      <template v-for="(group, index) in sections" :key="index">
        <Divider v-if="index" />
        <FoundationSection v-for="(section, sectionIndex) in group" :key="sectionIndex"
          :title="section.title" :content="section.content" />
      </template>
      <template v-if="category">
        <Divider />
        <FoundationTokenTables :category="category" />
      </template>
    </VStack>
  </div>
</template>

<style scoped>
.sandbox-foundations { min-height: 100vh; }
.sandbox-foundations__bar {
  position: sticky; top: 48px; z-index: 10;
  padding: var(--spacing-3) var(--spacing-8);
  border-bottom: 1px solid var(--color-border); background: var(--color-background-body);
}
.sandbox-foundations__content { max-width: 960px; margin-inline: auto; padding: var(--spacing-8); }
@media (max-width: 640px) {
  .sandbox-foundations__bar, .sandbox-foundations__content { padding-inline: var(--spacing-3); }
}
</style>
