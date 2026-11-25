<script setup lang="ts">
import {computed, ref} from 'vue';
import {Card} from '@syntrofic/core/Card';
import {Divider} from '@syntrofic/core/Divider';
import {Grid} from '@syntrofic/core/Grid';
import {Layout, LayoutContent, LayoutHeader, LayoutPanel} from '@syntrofic/core/Layout';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {Selector} from '@syntrofic/core/Selector';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {StatusDot} from '@syntrofic/core/StatusDot';
import {Heading, Text} from '@syntrofic/core/Text';
import {Timestamp} from '@syntrofic/core/Timestamp';
import {useMediaQuery} from '../shared/composables';
import DashboardLineChart from '../shared/DashboardLineChart.vue';
import ServiceHealthRail from './ServiceHealthRail.vue';
import {
  ENV_FACTOR, ENV_LATENCY_FACTOR, ENV_OPTIONS, HOST_ROWS, KPI_BY_ENV, LATENCY_LINES, REGION_OPTIONS,
  SERIES, SEVERITY_RANK, SPARKLINES, SPARK_LEN, STATUS_DOT, STATUS_LABEL, STATUS_STROKE, TRAFFIC_LINES,
  UPTIME_COLOR, UPTIME_DAYS, UPTIME_LABEL, UPTIME_ORDER, buildUptime, dayLabel,
} from './data';
import type {Environment, HealthStatus, TimeWindow} from './data';

const timeWindow = ref<TimeWindow>('1d');
const windows: TimeWindow[] = ['1h', '1d', '7d'];
const environment = ref<Environment>('production');
const region = ref('all');
const isNarrow = useMediaQuery('(max-width: 1024px)');
const context = computed(() => [
  ENV_OPTIONS.find(option => option.value === environment.value)?.label,
  REGION_OPTIONS.find(option => option.value === region.value)?.label,
].join(' · '));
const rows = computed(() => HOST_ROWS.filter(row => row.environment === environment.value &&
  (region.value === 'all' || row.region === region.value)));
const uptime = computed(() => {
  const statuses = new Map<string, HealthStatus>();
  for (const row of rows.value) {
    const previous = statuses.get(row.service);
    if (previous === undefined || SEVERITY_RANK[row.status] < SEVERITY_RANK[previous]) {
      statuses.set(row.service, row.status);
    }
  }
  return [...statuses.entries()].sort(([a], [b]) => a.localeCompare(b))
    .map(([service, status]) => buildUptime(service, environment.value, status));
});
function uptimeLabel(service: typeof uptime.value[number]) {
  return UPTIME_DAYS + '-day uptime for ' + service.service + ': ' +
    (service.degradedDays === 0 && service.downDays === 0 ? 'no incidents.'
      : service.degradedDays + ' degraded ' + (service.degradedDays === 1 ? 'day' : 'days') +
        ', ' + service.downDays + ' with downtime.');
}
const stockSeries = computed(() => SERIES[timeWindow.value]);
const chartLabels = computed(() => stockSeries.value.points.map(point => point.label));
const charts = computed(() => [
  {title: 'Response latency', subtitle: 'Percentile latency across all services (ms)', unit: ' ms', axisUnit: ' ms', lines: LATENCY_LINES, scale: ENV_LATENCY_FACTOR[environment.value]},
  {title: 'Request volume by region', subtitle: 'Requests per minute (rpm)', unit: ' rpm', axisUnit: '', lines: TRAFFIC_LINES, scale: ENV_FACTOR[environment.value]},
].map(chart => ({
  ...chart,
  series: chart.lines.map(line => ({
    label: line.name,
    color: line.color,
    values: stockSeries.value.points.map(point => Math.round(point[line.key] * chart.scale)),
  })),
})));
</script>

<template>
  <Layout height="fill" class="tpl-service-health">
    <template #header>
      <LayoutHeader :padding="6" has-divider>
        <HStack :gap="3" v-align="center" h-align="between" wrap="wrap">
          <VStack :gap="1">
            <Heading :level="1">Service Health Monitor</Heading>
            <HStack :gap="2" v-align="center">
              <StatusDot variant="success" label="Live" is-pulsing tooltip="Auto-refreshing every 30s" />
              <Text type="supporting" color="secondary">Updated
                <Timestamp value="2026-06-30T21:15:00Z" format="relative" type="inherit" color="inherit" />
              </Text>
            </HStack>
          </VStack>
          <HStack :gap="2" v-align="center" wrap="wrap">
            <SegmentedControl label="Time window" :value="timeWindow" @update:value="timeWindow = $event as TimeWindow">
              <SegmentedControlItem v-for="option in windows" :key="option" :label="option" :value="option" />
            </SegmentedControl>
            <Selector label="Environment" is-label-hidden variant="secondary" size="lg" :options="ENV_OPTIONS"
              :value="environment" @update:value="environment = $event as Environment" />
            <Selector label="Region" is-label-hidden variant="secondary" size="lg" :options="REGION_OPTIONS"
              :value="region" @update:value="region = $event ?? 'all'" />
          </HStack>
        </HStack>
      </LayoutHeader>
    </template>
    <template #content>
      <LayoutContent :padding="6" role="main">
        <VStack :gap="10">
          <Grid :columns="{minWidth: 240, max: 4, repeat: 'fit'}" :gap="3">
            <Card v-for="kpi in KPI_BY_ENV[environment]" :key="kpi.key" :padding="5">
              <VStack :gap="2">
                <HStack :gap="2" h-align="between" v-align="center">
                  <Text type="label" color="secondary">{{ kpi.label }}</Text>
                  <StatusDot :variant="STATUS_DOT[kpi.status]" :label="kpi.statusLabel" />
                </HStack>
                <HStack :gap="3" v-align="center" wrap="wrap">
                  <Heading :level="2" :accessibility-level="3">{{ kpi.value }}</Heading>
                  <Text type="supporting" color="secondary">{{ kpi.deltaPositive ? '↑' : '↓' }} {{ kpi.delta }}</Text>
                </HStack>
                <DashboardLineChart compact :height="42" :label="kpi.label + ' trend'"
                  :series="[{label: kpi.label, color: STATUS_STROKE[kpi.status], values: SPARKLINES[kpi.key].slice(-SPARK_LEN[timeWindow])}]" />
              </VStack>
            </Card>
          </Grid>
          <Grid :columns="{minWidth: 320, max: 2, repeat: 'fit'}" :gap="3">
            <Card v-for="chart in charts" :key="chart.title" :padding="5">
              <VStack :gap="2">
                <Heading :level="3" :accessibility-level="2">{{ chart.title }}</Heading>
                <Text type="supporting" color="secondary">{{ chart.subtitle }}</Text>
                <DashboardLineChart :height="280" :label="chart.title" :labels="chartLabels"
                  :series="chart.series" :unit="chart.unit" :axis-unit="chart.axisUnit" :tooltip-digits="0" :ticks="stockSeries.ticks" />
              </VStack>
            </Card>
          </Grid>
          <Divider />
          <VStack :gap="6">
            <HStack :gap="3" h-align="between" v-align="center" wrap="wrap">
              <VStack>
                <Heading :level="2">All services</Heading>
                <Text type="supporting" color="secondary">Daily uptime over the last {{ UPTIME_DAYS }} days · {{ context }}</Text>
              </VStack>
              <HStack :gap="4" wrap="wrap">
                <HStack v-for="status in UPTIME_ORDER" :key="status" :gap="2" v-align="center">
                  <i class="tpl-health-dot" :style="{background: UPTIME_COLOR[status]}" />
                  <Text type="supporting" color="secondary">{{ UPTIME_LABEL[status] }}</Text>
                </HStack>
              </HStack>
            </HStack>
            <Text v-if="!uptime.length" color="secondary">No services match these filters.</Text>
            <VStack v-for="service in uptime" :key="service.service" :gap="2">
              <HStack :gap="3" h-align="between" v-align="center">
                <HStack :gap="2" v-align="center">
                  <StatusDot :variant="STATUS_DOT[service.status]" :label="STATUS_LABEL[service.status]" :is-pulsing="service.status === 'critical'" />
                  <Text type="label">{{ service.service }}</Text>
                </HStack>
                <Text type="supporting" color="secondary">{{ service.uptime.toFixed(2) }}% uptime</Text>
              </HStack>
              <div class="tpl-health-uptime" role="img" :aria-label="uptimeLabel(service)">
                <i v-for="(status, index) in service.days" :key="index" :style="{background: UPTIME_COLOR[status]}"
                  :title="dayLabel(index) + ' · ' + UPTIME_LABEL[status]" />
              </div>
            </VStack>
          </VStack>
          <Card v-if="isNarrow" :padding="0">
            <ServiceHealthRail :rows="rows" :context="context" />
          </Card>
        </VStack>
      </LayoutContent>
    </template>
    <template v-if="!isNarrow" #end>
      <LayoutPanel :width="400" :padding="0" has-divider is-scrollable role="complementary" label="Alerts and service breakdown">
        <ServiceHealthRail :rows="rows" :context="context" sticky />
      </LayoutPanel>
    </template>
  </Layout>
</template>

<style scoped>
.tpl-service-health {height: 100dvh;}
.tpl-health-uptime {display: grid; grid-template-columns: repeat(90, minmax(0, 1fr)); gap: 2px;}
.tpl-health-uptime i {height: 24px; border-radius: 2px;}
.tpl-health-dot {width: 8px; height: 8px; border-radius: 50%;}
@media (max-width: 480px) {.tpl-health-uptime {gap: 1px;}}
</style>
