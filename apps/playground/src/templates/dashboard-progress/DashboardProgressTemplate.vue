<script setup lang="ts">
import {computed, h, ref} from 'vue';
import {Avatar} from '@syntrofic/core/Avatar';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {Icon} from '@syntrofic/core/Icon';
import {StopSolidIcon} from '../shared/templateIcons';
import {Divider} from '@syntrofic/core/Divider';
import {Grid} from '@syntrofic/core/Grid';
import {Layout, LayoutContent, LayoutHeader} from '@syntrofic/core/Layout';
import {ProgressBar} from '@syntrofic/core/ProgressBar';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Table, proportional} from '@syntrofic/core/Table';
import type {TableColumn} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import {Timestamp} from '@syntrofic/core/Timestamp';
import {useToast} from '@syntrofic/core/Toast';
import {Tooltip} from '@syntrofic/core/Tooltip';
import DashboardRiskRow from './DashboardRiskRow.vue';
import DashboardLineChart from '../shared/DashboardLineChart.vue';
import {
  ACTUAL_COLOR, BURNDOWN, IDEAL_COLOR, MILESTONES, PHASE_LABEL, PROGRAM_STATUS, PROJECT_DAY,
  RAG_BADGE, RAG_FILL, RAG_LABEL, RISKS, TASK_COUNT_TOTAL, TASK_POINTS_TOTAL, TASK_STATUS,
  TIMELINE_DAYS, TIMELINE_TICKS, WORKSTREAMS, byPhase,
} from './data';
import type {Phase, Workstream} from './data';

const phase = ref<Phase>('all');
const phases = [{label: 'All', value: 'all'}, {label: 'Build', value: 'build'}, {label: 'Beta', value: 'beta'}, {label: 'GA', value: 'ga'}];
const milestones = computed(() => byPhase(MILESTONES, phase.value));
const workstreams = computed(() => byPhase(WORKSTREAMS, phase.value));
const risks = computed(() => byPhase(RISKS, phase.value));
const showToast = useToast();
const position = (day: number) => (day / TIMELINE_DAYS) * 100 + '%';
const storyShare = (points: number) => points / TASK_POINTS_TOTAL * 100;
let accumulated = 0;
const segments = TASK_STATUS.map(segment => {
  const from = accumulated;
  accumulated += storyShare(segment.points);
  return {...segment, from, to: accumulated};
});
const donutFill = 'conic-gradient(' + segments.flatMap(segment => [
  segment.color + ' ' + segment.from + '% ' + (segment.to - 0.5) + '%',
  'transparent ' + (segment.to - 0.5) + '% ' + segment.to + '%',
]).join(', ') + ')';
const activeSegment = ref<typeof segments[number] | undefined>();
const segmentDetails = (segment: typeof segments[number]) =>
  Math.round(storyShare(segment.points)) + '% · ' + segment.points + ' pts · ' + segment.tasks + ' tasks';

function selectSlice(event: PointerEvent) {
  if (!(event.currentTarget instanceof HTMLElement)) return;
  const bounds = event.currentTarget.getBoundingClientRect();
  const x = event.clientX - bounds.left - bounds.width / 2;
  const y = event.clientY - bounds.top - bounds.height / 2;
  const radius = Math.hypot(x, y);
  const angle = (Math.atan2(x, -y) / (2 * Math.PI) + 1) % 1 * 100;
  activeSegment.value = radius >= bounds.width * 0.34 && radius <= bounds.width / 2
    ? segments.find(segment => angle >= segment.from && angle < segment.to)
    : undefined;
}

const columns: TableColumn<Workstream>[] = [
  {key: 'name', header: 'Workstream', width: proportional(1, {minWidth: 160}), renderCell: row =>
    h(VStack, {gap: 0}, () => [
      h(Text, {weight: 'semibold'}, () => row.name),
      h(Text, {type: 'supporting', color: 'secondary'}, () => PHASE_LABEL[row.phase]),
    ])},
  {key: 'owner', header: 'Owner', width: proportional(1, {minWidth: 160}), renderCell: row =>
    h(HStack, {gap: 2, vAlign: 'center'}, () => [
      h(Avatar, {size: 'sm', name: row.owner}),
      h(Text, {}, () => row.owner),
    ])},
  {key: 'percent', header: '% complete', width: proportional(2, {minWidth: 200}), renderCell: row =>
    h(VStack, {gap: 1}, () => [
      h(ProgressBar, {value: row.percent, max: 100, label: row.name + ' progress', isLabelHidden: true}),
      h(Text, {type: 'supporting', color: 'secondary'}, () => row.percent + '%'),
    ])},
  {key: 'due', header: 'Due', width: proportional(1, {minWidth: 120}), renderCell: row =>
    h(Timestamp, {value: row.due, format: 'date'})},
  {key: 'status', header: 'Status', width: proportional(1, {minWidth: 120}), renderCell: row =>
    h(Badge, {label: RAG_LABEL[row.status], variant: RAG_BADGE[row.status]})},
];

function exportStatus() {
  showToast({body: 'Demo: the program status would export here', uniqueID: 'export-status'});
}
</script>

<template>
  <Layout height="fill">
    <template #header>
      <LayoutHeader :padding="6" has-divider>
        <HStack class="tpl-progress-column" :gap="3" h-align="between" v-align="center" wrap="wrap">
          <VStack :gap="1">
            <Heading :level="1">Aurora Launch</Heading>
            <HStack :gap="2" v-align="center" wrap="wrap">
              <Text color="secondary">Target GA ·</Text>
              <Timestamp value="2026-06-30T00:00:00Z" format="date" type="body" color="secondary" />
              <Badge :label="RAG_LABEL[PROGRAM_STATUS]" :variant="RAG_BADGE[PROGRAM_STATUS]" />
            </HStack>
          </VStack>
          <HStack :gap="2" wrap="wrap">
            <SegmentedControl label="Release phase" :value="phase" @update:value="phase = $event as Phase">
              <SegmentedControlItem v-for="option in phases" :key="option.value" :label="option.label" :value="option.value" />
            </SegmentedControl>
            <Button label="Export status" variant="secondary" @click="exportStatus" />
          </HStack>
        </HStack>
      </LayoutHeader>
    </template>
    <template #content>
      <LayoutContent :padding="6" role="main">
        <VStack class="tpl-progress-column" :gap="10">
          <VStack :gap="6">
            <HStack :gap="3" v-align="center" wrap="wrap">
              <Heading :level="2">Milestone timeline</Heading>
              <Text type="supporting" color="secondary">Project days 0–{{ TIMELINE_DAYS }} · dashed line marks today</Text>
            </HStack>
            <Text v-if="!milestones.length" color="secondary">No milestones in this phase.</Text>
            <div v-else class="tpl-progress-x-scroll">
              <div class="tpl-progress-timeline">
                <div class="tpl-progress-timeline-axis">
                  <span v-for="tick in TIMELINE_TICKS" :key="tick" :style="{left: position(tick)}">D{{ tick }}</span>
                  <span :style="{left: position(PROJECT_DAY)}">Today</span>
                </div>
                <div v-for="milestone in milestones" :key="milestone.id" class="tpl-progress-milestone">
                  <Text type="label">{{ milestone.name }}</Text>
                  <div class="tpl-progress-milestone-track">
                    <i class="tpl-progress-today" :style="{left: position(PROJECT_DAY)}" />
                    <div tabindex="0" class="tpl-progress-milestone-bar"
                      :aria-label="milestone.name + ' · ' + milestone.dateLabel + ' · ' + RAG_LABEL[milestone.status]"
                      :title="milestone.dateLabel + ' · ' + PHASE_LABEL[milestone.phase]"
                      :style="{left: position(milestone.start), width: position(milestone.end - milestone.start), background: RAG_FILL[milestone.status]}" />
                  </div>
                </div>
              </div>
            </div>
          </VStack>
          <Divider />
          <Grid :columns="{minWidth: 320, max: 3, repeat: 'fit'}" :gap="10">
            <VStack :gap="5">
              <VStack :gap="1">
                <Heading :level="3" :accessibility-level="2">Overall progress</Heading>
                <Text type="supporting" color="secondary">{{ TASK_COUNT_TOTAL }} tasks · {{ TASK_POINTS_TOTAL }} story points</Text>
              </VStack>
              <div class="tpl-progress-donut" :style="{background: donutFill}" role="img" :aria-label="'Story points across ' + TASK_STATUS.length + ' task statuses'"
                @pointermove="selectSlice" @pointerleave="activeSegment = undefined">
                <div class="tpl-progress-donut-center">
                  <template v-if="activeSegment">
                    <strong class="tpl-progress-donut-name">{{ activeSegment.label }}</strong>
                    <span>{{ segmentDetails(activeSegment) }}</span>
                  </template>
                  <template v-else><strong>{{ TASK_POINTS_TOTAL }}</strong><span>story points</span></template>
                </div>
              </div>
              <Tooltip v-for="segment in segments" :key="segment.key" :content="segmentDetails(segment)">
                <HStack :gap="2" v-align="center" tabindex="0">
                  <Icon :icon="StopSolidIcon" size="xsm" :style="{color: segment.color}" />
                  <Text type="supporting">{{ segment.label }}</Text>
                </HStack>
              </Tooltip>
            </VStack>
            <VStack :gap="5">
              <VStack :gap="1">
                <Heading :level="3" :accessibility-level="2">Scope burndown</Heading>
                <Text type="supporting" color="secondary">Remaining story points · {{ BURNDOWN.length }} weeks</Text>
              </VStack>
              <DashboardLineChart label="Scope burndown" unit=" pts" axis-unit="" :tooltip-digits="0" :ticks="[0, 3, 6, 9, 12]" :labels="BURNDOWN.map(point => point.label)" :series="[
                {label: 'Ideal', color: IDEAL_COLOR, values: BURNDOWN.map(point => point.ideal), dashed: true},
                {label: 'Actual', color: ACTUAL_COLOR, values: BURNDOWN.map(point => point.actual)},
              ]" />
            </VStack>
            <VStack :gap="5">
              <VStack :gap="1">
                <Heading :level="3" :accessibility-level="2">Blockers &amp; risks</Heading>
                <Text type="supporting" color="secondary">Hover or focus a row for detail</Text>
              </VStack>
              <EmptyState v-if="!risks.length" title="No open blockers or risks"
                description="Nothing flagged for the selected phase. Keep it up." is-compact>
                <template #icon><Icon icon="success" size="lg" color="success" /></template>
              </EmptyState>
              <ul v-else class="tpl-progress-risk-list">
                <DashboardRiskRow v-for="risk in risks" :key="risk.id" :risk="risk" />
              </ul>
            </VStack>
          </Grid>
          <Divider />
          <VStack :gap="6">
            <HStack :gap="3" v-align="center">
              <Heading :level="2">Workstreams</Heading>
              <Text type="supporting" color="secondary">{{ workstreams.length }} of {{ WORKSTREAMS.length }}</Text>
            </HStack>
            <Text v-if="!workstreams.length" color="secondary">No workstreams in this phase.</Text>
            <Table v-else :data="workstreams" :columns="columns" id-key="id"
              density="balanced" dividers="rows" has-hover />
          </VStack>
        </VStack>
      </LayoutContent>
    </template>
  </Layout>
</template>

<style scoped>
.tpl-progress-risk-list {list-style: none; margin: 0; padding: 0;}
.tpl-progress-column {max-width: 1440px; margin-inline: auto;}
.tpl-progress-x-scroll {overflow: auto;}
.tpl-progress-timeline {min-width: 650px; padding-inline-end: 18px;}
.tpl-progress-timeline-axis {height: 22px; position: relative; margin-inline-start: 175px; color: var(--color-text-secondary); font-size: 11px;}
.tpl-progress-timeline-axis span {position: absolute; transform: translateX(-50%); white-space: nowrap;}
.tpl-progress-milestone {display: grid; grid-template-columns: 165px 1fr; align-items: center; gap: 10px;}
.tpl-progress-milestone-track {height: 40px; position: relative; border-top: 1px solid var(--color-border);}
.tpl-progress-today {position: absolute; height: 100%; border-left: 1px dashed var(--color-text-secondary);}
.tpl-progress-milestone-bar {position: absolute; top: 8px; height: 23px; min-width: 5px; border-radius: 4px;}
.tpl-progress-donut {width: 208px; max-width: 100%; aspect-ratio: 1; border-radius: 50%; margin-inline: auto; display: grid; place-items: center;}
.tpl-progress-donut-center {width: 68%; aspect-ratio: 1; display: grid; place-content: center; text-align: center; border-radius: 50%; background: var(--color-bg-page);}
.tpl-progress-donut strong {font-size: 24px;}
.tpl-progress-donut .tpl-progress-donut-name {font-size: 14px;}
.tpl-progress-donut span {font-size: 12px; color: var(--color-text-secondary);}
</style>
