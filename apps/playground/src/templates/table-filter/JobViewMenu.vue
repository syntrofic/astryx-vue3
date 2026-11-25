<script setup lang="ts">
import {computed, ref, useId} from 'vue';
import {BottomSheet} from '@syntrofic/core/BottomSheet';
import {Button} from '@syntrofic/core/Button';
import {Icon} from '@syntrofic/core/Icon';
import {Popover} from '@syntrofic/core/Popover';
import {Tab, TabList} from '@syntrofic/core/TabList';
import {Heading} from '@syntrofic/core/Text';
import JobViewPanel from './JobViewPanel.vue';
import type {ViewState} from './jobData';
import {
  ChevronDownIcon,
  GroupRowsIcon,
  PinIcon,
  TableIcon,
  ViewColumnsIcon,
} from './jobIcons';

defineProps<{view: ViewState; compact: boolean}>();
const emit = defineEmits<{change: [view: ViewState]}>();
const open = ref(false);
const sections = [
  {key: 'columns', label: 'Columns', icon: ViewColumnsIcon},
  {key: 'density', label: 'Density', icon: TableIcon},
  {key: 'sticky', label: 'Sticky Columns', icon: PinIcon},
  {key: 'grouping', label: 'Grouping', icon: GroupRowsIcon},
] as const;
type SectionKey = (typeof sections)[number]['key'];
const section = defineModel<SectionKey>('section', {default: 'columns'});
const title = computed(
  () => sections.find((item) => item.key === section.value)?.label,
);
const panelId = useId();
</script>

<template>
  <template v-if="compact">
    <Button label="View options" variant="ghost" size="sm" @click="open = true">
      <template #end-content
        ><Icon :icon="ChevronDownIcon" size="sm"
      /></template>
    </Button>
    <BottomSheet
      label="View options"
      height="tall"
      :padding="0"
      :is-open="open"
      @open-change="open = $event"
    >
      <TabList
        label="View options"
        role="tablist"
        :value="section"
        has-divider
        @change="(value) => (section = value as SectionKey)"
      >
        <Tab
          v-for="item in sections"
          :id="`${panelId}-tab-${item.key}`"
          :key="item.key"
          :label="item.label"
          :value="item.key"
          :panel-id="panelId"
        >
          <template #icon><Icon :icon="item.icon" size="sm" /></template>
        </Tab>
      </TabList>
      <div
        :id="panelId"
        class="job-view-sheet-panel"
        role="tabpanel"
        :aria-labelledby="`${panelId}-tab-${section}`"
      >
        <JobViewPanel
          :view="view"
          :section="section"
          compact
          @change="emit('change', $event)"
        />
      </div>
    </BottomSheet>
  </template>
  <Popover
    v-else
    label="View options"
    placement="below"
    alignment="end"
    :width="660"
    :padding="0"
    :is-open="open"
    @open-change="open = $event"
  >
    <Button label="View options" variant="ghost" size="sm">
      <template #end-content
        ><Icon :icon="ChevronDownIcon" size="sm"
      /></template>
    </Button>
    <template #content>
      <div class="job-view-popover">
        <div class="job-view-rail">
          <Button
            v-for="item in sections"
            :key="item.key"
            :label="item.label"
            :variant="section === item.key ? 'secondary' : 'ghost'"
            :aria-pressed="section === item.key"
            @click="section = item.key"
          >
            <template #icon><Icon :icon="item.icon" size="sm" /></template>
          </Button>
        </div>
        <div class="job-view-pane">
          <Heading :level="3" class="job-view-title">{{ title }}</Heading>
          <JobViewPanel
            :view="view"
            :section="section"
            :compact="false"
            @change="emit('change', $event)"
          />
        </div>
      </div>
    </template>
  </Popover>
</template>

<style scoped>
.job-view-popover {
  display: grid;
  grid-template-columns: 185px minmax(0, 1fr);
}
.job-view-rail {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-1);
  padding: var(--spacing-1);
  border-inline-end: var(--border-width) solid var(--color-border);
}
.job-view-rail :deep(.astryx-button) {
  justify-content: flex-start;
}
.job-view-pane {
  min-inline-size: 0;
}
.job-view-title {
  margin: 0;
  padding: var(--spacing-4);
  padding-block-end: var(--spacing-3);
}
.job-view-sheet-panel {
  padding-block-start: var(--spacing-3);
}
</style>
