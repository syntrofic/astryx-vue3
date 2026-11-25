<script setup lang="ts">
import {computed, ref} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Banner} from '@syntrofic/core/Banner';
import {Card} from '@syntrofic/core/Card';
import {Divider} from '@syntrofic/core/Divider';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {Grid} from '@syntrofic/core/Grid';
import {Heading, Text} from '@syntrofic/core/Text';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {TextInput} from '@syntrofic/core/TextInput';
import MotionLabPageFrame from './MotionLabPageFrame.vue';
import MotionEvidenceTable from './MotionEvidenceTable.vue';
import {COST_LABEL, COST_VARIANT} from './motionCost';
import {measure, PREVIEW_GROUPS, PREVIEW_PLAN} from './previewPlan';

const verdictVariant = {GOOD: 'success', PARTIAL: 'warning', ADD: 'error', NONE: 'neutral'} as const;
const priorityLabel = {1: 'P1 · decides an open question', 2: 'P2 · high-frequency surface', 3: 'P3 · completeness'};
const verdict = ref('all');
const status = ref('all');
const query = ref('');
const prepared = PREVIEW_PLAN.map(row => ({row, measurement: measure(row),
  text: [row.component, row.today, row.gap, row.shows, row.hardCase, row.group].join(' ').toLowerCase(),
}));
const filtered = computed(() => {
  const needle = query.value.trim().toLowerCase();
  return prepared.filter(({row, text}) =>
    (verdict.value === 'all' || row.verdict === verdict.value) &&
    (status.value === 'all' || row.status === status.value) && text.includes(needle));
});
const groups = computed(() => PREVIEW_GROUPS.map(group => ({
  group, items: filtered.value.filter(({row}) => row.group === group),
})).filter(entry => entry.items.length));
const specified = PREVIEW_PLAN.filter(row => row.status === 'specified');
const disagreements = prepared.filter(({measurement}) => measurement.kind === 'contradiction').length;
const queue = [...specified].sort((a, b) => a.priority - b.priority || PREVIEW_GROUPS.indexOf(a.group) - PREVIEW_GROUPS.indexOf(b.group));
const summary = [
  [PREVIEW_PLAN.length, 'Rows across six surfaces'],
  [PREVIEW_PLAN.length - specified.length, 'Already have a rig in the lab'],
  [specified.length, 'Specified, not built'],
  [disagreements, 'Rows where the brief and the audit disagree'],
] as const;
</script>

<template>
  <MotionLabPageFrame title="Preview plan"
    intro="Every component in the audit, what its preview has to demonstrate, and the controls it needs. The hard case is the column that matters: a preview that only shows the easy case is worth nothing."
    decides="What every remaining preview has to show before it is worth building.">
    <template #badges><Badge :label="`${PREVIEW_PLAN.length} rows`" /></template>
    <Grid :columns="{minWidth: 200}" :gap="3">
      <Card v-for="[count, label] in summary" :key="label" :padding="4">
        <VStack :gap="0.5"><Heading :level="3">{{ count }}</Heading><Text type="supporting" color="secondary">{{ label }}</Text></VStack>
      </Card>
    </Grid>
    <Banner status="warning" :title="`${disagreements} verdicts do not survive the measurement`">
      <template #description>
        <Text>Almost all of them are the same mechanism: the brief credits a component with the motion it inherits, and the audit measures per directory. Tooltip, HoverCard, Popover and the overflow layers get their entry from <code>Layer/</code>; FieldStatus gets its slide from <code>hooks/containerReveal.stylex.ts</code>. Neither reading is wrong, but a rubric scoring components one at a time will score these wrong unless it knows where to look.</Text>
      </template>
    </Banner>
    <VStack :gap="3">
      <HStack :gap="3" wrap="wrap" v-align="end">
        <SegmentedControl label="Filter by verdict" :value="verdict" size="sm" :on-change="value => verdict = String(value)">
          <SegmentedControlItem value="all" label="All" />
          <SegmentedControlItem v-for="option in ['GOOD', 'PARTIAL', 'ADD', 'NONE']" :key="option" :value="option" :label="option" />
        </SegmentedControl>
        <SegmentedControl label="Filter by status" :value="status" size="sm" :on-change="value => status = String(value)">
          <SegmentedControlItem value="all" label="All" />
          <SegmentedControlItem value="built" label="Built" />
          <SegmentedControlItem value="specified" label="Specified" />
        </SegmentedControl>
        <TextInput label="Search" is-label-hidden placeholder="Search components, gaps, hard cases" :value="query"
          :on-change="value => query = value" has-clear :width="280" />
        <Text type="supporting" color="secondary" aria-live="polite">{{ filtered.length }} of {{ PREVIEW_PLAN.length }}</Text>
      </HStack>
      <EmptyState v-if="!filtered.length" title="Nothing matches" description="No row matches that combination of verdict, status and search." />
      <VStack v-for="{group, items} in groups" :key="group" :gap="2">
        <HStack :gap="2" v-align="center"><Heading :level="2">{{ group }}</Heading><Badge :label="String(items.length)" /></HStack>
        <Grid :columns="{minWidth: 420, max: 2}" :gap="3">
          <Card v-for="{row, measurement} in items" :key="row.id" :padding="4">
            <VStack :gap="2">
              <VStack :gap="1">
                <HStack :gap="1.5" v-align="center" wrap="wrap">
                  <Text weight="semibold">{{ row.component }}</Text>
                  <Badge :variant="verdictVariant[row.verdict]" :label="row.verdict" />
                  <Badge :variant="row.status === 'built' ? 'success' : 'neutral'" :label="row.status === 'built' ? `built · ${row.rig ?? ''}` : 'specified'" />
                  <Badge :label="priorityLabel[row.priority]" />
                  <Badge v-if="row.motionCost !== 'idle'" :variant="COST_VARIANT[row.motionCost]" :label="`${COST_LABEL[row.motionCost]} idle cost`" />
                </HStack>
                <Text type="supporting" color="secondary">Today: {{ row.today }}</Text>
                <Text v-if="row.motionCostWhy" type="supporting" color="secondary"><strong>{{ COST_LABEL[row.motionCost] }} idle cost:</strong> {{ row.motionCostWhy }}</Text>
                <Text type="supporting" color="secondary">Gap: {{ row.gap }}</Text>
              </VStack>
              <Divider />
              <VStack :gap="0.5">
                <Text type="supporting" weight="semibold">The preview must show</Text>
                <Text type="supporting" color="secondary">{{ row.shows }}</Text>
              </VStack>
              <VStack :gap="0.5">
                <Text type="supporting" weight="semibold">The hard case that decides the technique</Text>
                <Text type="supporting" color="secondary">{{ row.hardCase }}</Text>
              </VStack>
              <HStack v-if="row.controls.length" :gap="1" wrap="wrap">
                <Badge v-for="control in row.controls" :key="control" variant="info" :label="control" />
              </HStack>
              <Banner v-if="measurement.kind === 'contradiction' || measurement.kind === 'nuance'"
                :status="measurement.kind === 'contradiction' ? 'error' : 'warning'"
                :title="measurement.kind === 'contradiction' ? 'Brief and measurement disagree' : 'Measured differently'"
                :description="measurement.note" />
              <Text v-else-if="measurement.kind === 'unmeasured' && measurement.note" type="supporting" color="secondary">{{ measurement.note }}</Text>
            </VStack>
          </Card>
        </Grid>
      </VStack>
    </VStack>

    <VStack :gap="3">
      <Heading :level="2">Build queue</Heading>
      <Text color="secondary">The {{ specified.length }} specified previews in priority order. P1 rows each settle an open question, so they are worth building before the decision meeting rather than after it.</Text>
      <MotionEvidenceTable :columns="['Priority', 'Component', 'Surface', 'Why it is worth building']"
        :rows="queue.map(row => [`P${row.priority}`, row.component, row.group, row.hardCase])">
        <template #cell-0="{value}"><Badge :variant="value === 'P1' ? 'error' : value === 'P2' ? 'warning' : 'neutral'" :label="String(value)" /></template>
      </MotionEvidenceTable>
    </VStack>
  </MotionLabPageFrame>
</template>
