<script setup lang="ts">
import {Icon} from '@syntrofic/core/Icon';
import {StopSolidIcon} from '../shared/templateIcons';
import {computed, h, ref} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Divider} from '@syntrofic/core/Divider';
import {Grid} from '@syntrofic/core/Grid';
import {Layout, LayoutContent, LayoutHeader} from '@syntrofic/core/Layout';
import {ProgressBar} from '@syntrofic/core/ProgressBar';
import {Selector} from '@syntrofic/core/Selector';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Table, proportional} from '@syntrofic/core/Table';
import type {TableColumn} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import {useToast} from '@syntrofic/core/Toast';
import DashboardLineChart from '../shared/DashboardLineChart.vue';
import {
  ACQUISITION, ACQ_MAX, ACTIVE_TICKS, ACTIVE_TREND, AGE_DATA, COLORS, DEVICE_DATA, DEVICE_OPTIONS,
  GENDER_DATA, OVERVIEW_METRICS, RANGE_OPTIONS, SEGMENT_OPTIONS, formatNumber,
} from './data';
import type {AcqRow, DateRange, DeviceFilter, Segment} from './data';

const range = ref<DateRange>('90d');
const segment = ref<Segment>('all');
const device = ref<DeviceFilter>('all');
const showToast = useToast();
const summary = computed(() => [
  SEGMENT_OPTIONS.find(option => option.value === segment.value)?.label,
  DEVICE_OPTIONS.find(option => option.value === device.value)?.label,
  RANGE_OPTIONS.find(option => option.value === range.value)?.label,
].join(' · '));
const breakdowns = [
  {title: 'Age', data: AGE_DATA}, {title: 'Gender', data: GENDER_DATA}, {title: 'Device', data: DEVICE_DATA},
];
const devices = [
  {label: 'Mobile', color: COLORS.blue, values: ACTIVE_TREND.map(point => point.mobile), area: true},
  {label: 'Desktop', color: COLORS.teal, values: ACTIVE_TREND.map(point => point.desktop), area: true},
  {label: 'Tablet', color: COLORS.orange, values: ACTIVE_TREND.map(point => point.tablet)},
];
const dates = ACTIVE_TREND.map(point => point.label);
const periods = [{key: 'dd', label: 'DoD'}, {key: 'ww', label: 'WoW'}, {key: 'mm', label: 'MoM'}, {key: 'yy', label: 'YoY'}] as const;
const signed = (value: number) => (value > 0 ? '+' : '') + value.toFixed(1) + '%';

const columns: TableColumn<AcqRow>[] = [
  {key: 'channel', header: 'Channel', width: proportional(2)},
  {key: 'users', header: 'Users', width: proportional(2), renderCell: row => h(HStack, {
    gap: 3, vAlign: 'center',
  }, () => [
    h('span', {style: {minWidth: '64px'}}, formatNumber(row.users)),
    h(ProgressBar, {value: row.users, max: ACQ_MAX, label: row.channel, isLabelHidden: true, style: {flex: 1}}),
  ])},
  {key: 'share', header: 'Share', width: proportional(1), renderCell: row => row.share + '%'},
  {key: 'delta', header: 'Change', width: proportional(1), renderCell: row =>
    h(Badge, {variant: row.delta < 0 ? 'red' : 'green', label: signed(row.delta)})},
];

function exportDashboard() {
  showToast({body: 'Demo: this dashboard would export here', uniqueID: 'export-dashboard'});
}
</script>

<template>
  <Layout height="fill" :content-width="1440">
    <template #header>
      <LayoutHeader has-divider>
        <HStack :gap="3" v-align="center" h-align="between" wrap="wrap">
          <VStack>
            <Heading :level="1">Data Dashboard</Heading>
            <Text type="supporting" color="secondary">User analytics overview · {{ summary }}</Text>
          </VStack>
          <HStack :gap="2" wrap="wrap">
            <Selector label="Date range" is-label-hidden :options="RANGE_OPTIONS" :value="range" @update:value="range = $event as DateRange" />
            <Selector label="Segment" is-label-hidden :options="SEGMENT_OPTIONS" :value="segment" @update:value="segment = $event as Segment" />
            <Selector label="Device" is-label-hidden :options="DEVICE_OPTIONS" :value="device" @update:value="device = $event as DeviceFilter" />
            <Button label="Export" variant="secondary" @click="exportDashboard" />
          </HStack>
        </HStack>
      </LayoutHeader>
    </template>
    <template #content>
      <LayoutContent role="main" :padding="6">
        <VStack :gap="10">
          <VStack :gap="6">
            <HStack :gap="3" v-align="center" wrap="wrap">
              <Heading :level="2">Key metrics</Heading>
              <Text type="supporting" color="secondary">Change vs. prior day, week, month, and year</Text>
            </HStack>
            <div class="tpl-comparison-metrics">
              <Card v-for="metric in OVERVIEW_METRICS" :key="metric.key" :padding="4">
                <VStack :gap="2">
                  <Text type="label" color="secondary">{{ metric.label }}</Text>
                  <HStack :gap="3" h-align="between" v-align="center">
                    <Heading :level="2" :accessibility-level="3">{{ metric.value }}</Heading>
                    <Badge :variant="(metric.deltas.dd >= 0) === metric.higherIsBetter ? 'green' : 'red'"
                      :label="metric.deltas.dd >= 0 ? '↑' : '↓'" />
                  </HStack>
                  <DashboardLineChart compact :height="36" :label="metric.label + ' trend'" :series="[
                    {label: metric.label, color: (metric.deltas.dd >= 0) === metric.higherIsBetter ? COLORS.green : COLORS.orange, values: metric.spark.map(point => point.v)},
                  ]" />
                  <HStack :gap="2" wrap="wrap">
                    <VStack v-for="period in periods" :key="period.key" :gap="1">
                      <Text type="supporting" color="secondary">{{ period.label }}</Text>
                      <Text type="supporting">{{ signed(metric.deltas[period.key]) }}</Text>
                    </VStack>
                  </HStack>
                </VStack>
              </Card>
            </div>
          </VStack>
          <VStack :gap="6">
            <HStack :gap="3" v-align="center" wrap="wrap">
              <Heading :level="2">Devices</Heading>
              <Text type="supporting" color="secondary">Daily active users (thousands)</Text>
            </HStack>
            <Card :padding="6">
              <VStack :gap="6">
                <Text type="label">Daily active users by device type</Text>
                <DashboardLineChart label="Daily active users by device type" :height="280" :labels="dates" :ticks="ACTIVE_TICKS" :series="devices" />
              </VStack>
            </Card>
          </VStack>
          <Divider />
          <VStack :gap="6">
            <HStack :gap="3" v-align="center" wrap="wrap">
              <Heading :level="2">Audience demographics</Heading>
              <Text type="supporting" color="secondary">Share of active users</Text>
            </HStack>
            <Grid :columns="{minWidth: 320, max: 3, repeat: 'fit'}" :gap="4">
              <Card v-for="group in breakdowns" :key="group.title" :padding="5">
                <VStack :gap="4">
                  <Heading :level="3">{{ group.title }}</Heading>
                  <div class="tpl-comparison-bar" role="img" :aria-label="group.title + ' distribution'">
                    <span v-for="item in group.data" :key="item.label"
                      :style="{background: item.color, width: item.value + '%'}" :title="item.label + ' · ' + item.value + '%'" />
                  </div>
                  <HStack v-for="item in group.data" :key="item.label" :gap="3" h-align="between">
                    <HStack :gap="2" v-align="center">
                      <Icon :icon="StopSolidIcon" size="xsm" :style="{color: item.color}" />
                      <Text type="supporting">{{ item.label }}</Text>
                    </HStack>
                    <Text type="supporting" weight="semibold" has-tabular-numbers>{{ item.value }}%</Text>
                  </HStack>
                </VStack>
              </Card>
            </Grid>
          </VStack>
          <VStack :gap="6">
            <HStack :gap="3" v-align="center" wrap="wrap">
              <Heading :level="2">Acquisition channels</Heading>
              <Text type="supporting" color="secondary">How users find the product</Text>
            </HStack>
            <Card><Table :data="ACQUISITION" :columns="columns" id-key="id" density="balanced" dividers="rows" has-hover /></Card>
          </VStack>
        </VStack>
      </LayoutContent>
    </template>
  </Layout>
</template>

<style scoped>
.tpl-comparison-metrics {display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 235px), 1fr)); gap: 12px;}
@media (min-width: 900px) {.tpl-comparison-metrics {grid-template-columns: repeat(4, minmax(0, 1fr));}}
.tpl-comparison-bar {display: flex; height: 24px; border-radius: 4px; overflow: hidden;}
</style>
