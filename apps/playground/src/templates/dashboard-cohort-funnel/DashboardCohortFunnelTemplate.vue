<script setup lang="ts">
import {computed, h, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Divider} from '@syntrofic/core/Divider';
import {Grid} from '@syntrofic/core/Grid';
import {Layout, LayoutContent, LayoutHeader} from '@syntrofic/core/Layout';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {Selector} from '@syntrofic/core/Selector';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Table, pixel} from '@syntrofic/core/Table';
import type {TableColumn} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import {useToast} from '@syntrofic/core/Toast';
import {Token} from '@syntrofic/core/Token';
import {Tooltip} from '@syntrofic/core/Tooltip';
import DashboardLineChart from '../shared/DashboardLineChart.vue';
import {
  COHORTS, FUNNEL_COLORS, FUNNEL_STAGES, KPIS, MAX_WEEKS, SEGMENT_OPTIONS, TREND, TREND_SERIES,
  TREND_TICKS, WINDOW_FACTOR, retentionColor,
} from './data';
import type {FunnelWindow, Segment} from './data';

const segment = ref<Segment>('all');
const funnelWindow = ref<FunnelWindow>('30d');
const windows: FunnelWindow[] = ['7d', '30d', '90d'];
const showToast = useToast();
const visitors = computed(() => FUNNEL_STAGES[0].users[segment.value]);
const headlineVisitors = computed(() => Math.round(visitors.value * WINDOW_FACTOR[funnelWindow.value]));
const conversion = computed(() =>
  FUNNEL_STAGES[FUNNEL_STAGES.length - 1].users[segment.value] / visitors.value * 100);
const bars = computed(() => FUNNEL_STAGES.map((stage, index) => {
  const users = stage.users[segment.value];
  const previous = FUNNEL_STAGES[index - 1];
  return {...stage, users, share: users / visitors.value * 100,
    step: previous ? {label: previous.label + ' → ' + stage.label, amount: users / previous.users[segment.value] * 100} : null,
    color: FUNNEL_COLORS[index % FUNNEL_COLORS.length]};
}));
const trendDates = TREND.map(point => point.label);
const trendSeries = TREND_SERIES.map(line => ({
  label: line.name, color: line.color, values: TREND.map(point => point[line.key]),
}));
const formatCount = (value: number) => value.toLocaleString('en-US');

const cohortRows = COHORTS.map((row, index) => ({...row, id: 'cohort-' + index}));
type CohortRow = typeof cohortRows[number] & Record<string, unknown>;
const cohortColumns: TableColumn<CohortRow>[] = [
  {key: 'label', header: 'Cohort', width: pixel(150)},
  {key: 'size', header: 'Users', width: pixel(90), renderCell: row => formatCount(row.size)},
  ...Array.from({length: MAX_WEEKS}, (_, week): TableColumn<CohortRow> => ({
    key: 'w' + week, header: 'W' + week, width: pixel(72),
    renderCell: row => {
      const percentage = row.retention[week];
      return percentage === undefined
        ? h(Text, {type: 'supporting', color: 'secondary'}, () => '—')
        : h(Token, {size: 'sm', color: retentionColor(percentage), label: percentage + '%'});
    },
  })),
];
const legend = [
  {label: '< 32%', color: 'red'}, {label: '32–40%', color: 'orange'},
  {label: '40–50%', color: 'yellow'}, {label: '50–70%', color: 'teal'},
  {label: '≥ 70%', color: 'green'},
] as const;

function exportFunnel() {
  showToast({body: 'Demo: this funnel and cohort report would export here', uniqueID: 'export-funnel'});
}
</script>

<template>
  <Layout height="fill" :padding="4" :content-width="1440">
    <template #header>
      <LayoutHeader has-divider>
        <HStack :gap="3" v-align="center" h-align="between" wrap="wrap">
          <VStack>
            <Heading :level="1">Funnel &amp; cohort analytics</Heading>
            <Text type="supporting" color="secondary">
              {{ formatCount(headlineVisitors) }} visitors · {{ conversion.toFixed(1) }}% end-to-end conversion
            </Text>
          </VStack>
          <HStack :gap="2" wrap="wrap">
            <SegmentedControl label="Funnel window" :value="funnelWindow" @update:value="funnelWindow = $event as FunnelWindow">
              <SegmentedControlItem v-for="option in windows" :key="option" :label="option" :value="option" />
            </SegmentedControl>
            <Selector label="Segment" is-label-hidden :options="SEGMENT_OPTIONS" :value="segment" @update:value="segment = $event as Segment" />
            <Button label="Export" variant="secondary" @click="exportFunnel" />
          </HStack>
        </HStack>
      </LayoutHeader>
    </template>
    <template #content>
      <LayoutContent role="main">
        <VStack :gap="10">
          <VStack :gap="4">
            <Grid :columns="{minWidth: 240, repeat: 'fit'}" :gap="3">
              <Card v-for="kpi in KPIS[segment]" :key="kpi.key" :padding="4">
                <VStack :gap="2">
                  <Text type="label" color="secondary">{{ kpi.label }}</Text>
                  <HStack :gap="3" v-align="center">
                    <Heading :level="2" :accessibility-level="3">{{ kpi.value }}</Heading>
                    <Token size="sm" :color="(kpi.delta >= 0) === kpi.higherIsBetter ? 'green' : 'red'"
                      :label="(kpi.delta > 0 ? '+' : '') + kpi.delta + '%'" />
                  </HStack>
                </VStack>
              </Card>
            </Grid>
            <Card :padding="6">
              <VStack :gap="6">
                <HStack :gap="3" v-align="center" wrap="wrap">
                  <Heading :level="2">Conversion funnel</Heading>
                  <Text type="supporting" color="secondary">{{ SEGMENT_OPTIONS.find(option => option.value === segment)?.label }} · {{ funnelWindow }}</Text>
                </HStack>
                <div class="tpl-funnel-chart" role="list" aria-label="Conversion funnel stage users">
                  <div v-for="stage in bars" :key="stage.key" class="tpl-funnel-row" role="listitem">
                    <Text type="supporting">{{ stage.label }}</Text>
                    <Tooltip :content="`${stage.label} · ${formatCount(stage.users)} users · ${stage.share.toFixed(1)}% of top${stage.step ? ' · ' + stage.step.amount.toFixed(1) + '% from previous step' : ''}`">
                      <div class="tpl-funnel-track" tabindex="0">
                        <div :style="{width: stage.share + '%', background: stage.color}" />
                      </div>
                    </Tooltip>
                    <Text type="supporting">{{ formatCount(stage.users) }}</Text>
                  </div>
                </div>
                <Divider />
                <Grid :columns="{minWidth: 200, repeat: 'fit'}" :gap="3">
                  <template v-for="stage in bars" :key="stage.key">
                    <VStack v-if="stage.step" :gap="1">
                      <Text type="label" color="secondary">{{ stage.step.label }}</Text>
                      <HStack :gap="2" v-align="center">
                        <Heading :level="3">{{ stage.step.amount.toFixed(1) }}%</Heading>
                        <Token size="sm" :color="stage.step.amount <= 45 ? 'red' : 'green'"
                          :label="'-' + (100 - stage.step.amount).toFixed(0) + '%'" />
                      </HStack>
                    </VStack>
                  </template>
                </Grid>
              </VStack>
            </Card>
            <Card :padding="6">
              <VStack :gap="6">
                <HStack :gap="3" v-align="center" wrap="wrap">
                  <Heading :level="2">Conversion over time</Heading>
                  <Text type="supporting" color="secondary">Stage conversion rates · trailing {{ TREND.length }} weeks</Text>
                </HStack>
                <DashboardLineChart label="Conversion over time" :height="280" :labels="trendDates" :ticks="TREND_TICKS" :series="trendSeries" unit="%" />
              </VStack>
            </Card>
          </VStack>
          <Divider />
          <VStack :gap="6">
            <HStack :gap="3" v-align="center" wrap="wrap">
              <Heading :level="2">Weekly retention cohorts</Heading>
              <Text type="supporting" color="secondary">Signup week × weeks since signup</Text>
            </HStack>
            <Card :padding="6">
              <VStack :gap="6">
                <Table :data="cohortRows" :columns="cohortColumns" id-key="id" density="balanced" dividers="rows" />
                <HStack :gap="2" v-align="center" wrap="wrap">
                  <Text type="supporting" color="secondary">Retention:</Text>
                  <Token v-for="item in legend" :key="item.color" size="sm" :color="item.color" :label="item.label" />
                </HStack>
              </VStack>
            </Card>
          </VStack>
        </VStack>
      </LayoutContent>
    </template>
  </Layout>
</template>

<style scoped>
.tpl-funnel-chart {display: grid; gap: 12px;}
.tpl-funnel-row {display: grid; grid-template-columns: minmax(76px, 128px) minmax(20px, 1fr) 64px; gap: 8px; align-items: center;}
.tpl-funnel-track {border-inline-start: 1px solid var(--color-border);}
.tpl-funnel-track div {height: 28px; border-radius: 0 4px 4px 0;}
.tpl-funnel-row > :last-child {text-align: end; font-variant-numeric: tabular-nums;}
</style>
