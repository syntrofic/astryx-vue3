<script setup lang="ts">
// Ported from Astryx at 00c318190. Copyright (c) Meta Platforms, Inc. and affiliates. MIT.
import { computed, ref } from 'vue'
import {
  SBadge, SButton, SCard, SComposedChart, SDashboard, SHeading, SIncidentConsole, SSegment, SSeparator,
  SSelect, SStack, SStatusDot, STable, SText, STimeline, STimelineItem, STimestamp, useImperativeAlertDialog, useToast,
  type BadgeTone, type CartesianChartProps, type ChartSeries, type DashboardMetric, type DashboardSnapshot,
  type IncidentStatus, type TableColumn,
} from '../src'
import data from './astryx-operations-data.json'

const props = defineProps<{ kind: string }>()
const analytics = data.dashboard
const monitor = data['dashboard-alert-rail']
const funnel = data['dashboard-cohort-funnel']
const comparison = data['dashboard-comparison']
const portfolio = data['dashboard-composition']
const launch = data['dashboard-progress']
const scorecard = data['dashboard-scorecard']
const incidents = data['incident-console']

const titles: Record<string, string> = {
  dashboard: 'Analytics Overview', 'dashboard-alert-rail': 'Service Health Monitor',
  'dashboard-cohort-funnel': 'Funnel & cohort analytics', 'dashboard-comparison': 'Data Dashboard',
  'dashboard-composition': 'My Portfolio', 'dashboard-progress': 'Aurora Launch',
  'dashboard-scorecard': 'Weekly Business Review',
}
const period = ref(props.kind === 'dashboard-alert-rail' ? '1d' : props.kind === 'dashboard-cohort-funnel' ? '30d' : props.kind === 'dashboard-scorecard' ? 'WoW' : '90d')
const dimension = ref(props.kind === 'dashboard-alert-rail' ? 'production' : 'all')
const region = ref('all')
const device = ref('all')
const phase = ref('all')
const portfolioRange = ref('1 year')
const portfolioRanges = ['1 month', '3 months', '6 months', '1 year', '5 years', 'All time']
const portfolioDays: Record<string, number> = { '1 month': 30, '3 months': 90, '6 months': 182 }
const toast = useToast()
const { show: confirm, element: Confirm } = useImperativeAlertDialog()
const isMonitor = computed(() => props.kind === 'dashboard-alert-rail')
const isComparison = computed(() => props.kind === 'dashboard-comparison')
const isFunnel = computed(() => props.kind === 'dashboard-cohort-funnel')
const isProgress = computed(() => props.kind === 'dashboard-progress')
const isScorecard = computed(() => props.kind === 'dashboard-scorecard')
const isPortfolio = computed(() => props.kind === 'dashboard-composition')
const monitorPeriod = computed(() => period.value as keyof typeof monitor.SERIES)
const environment = computed(() => dimension.value as keyof typeof monitor.KPI_BY_ENV)
const funnelPeriod = computed(() => period.value as keyof typeof funnel.WINDOW_FACTOR)
const segment = computed(() => dimension.value as keyof typeof funnel.KPIS)
const reviewPeriod = computed(() => period.value as keyof typeof scorecard.NARRATIVE)
const number = new Intl.NumberFormat('en-US')
const statusTones: Partial<Record<string, 'success' | 'warning' | 'danger'>> = {
  success: 'success', healthy: 'success', onTrack: 'success', resolved: 'success', critical: 'danger', blocked: 'danger',
  warning: 'warning', atRisk: 'warning', investigating: 'warning',
}
const statusTone = (status: string) => statusTones[status] ?? 'accent'
const options = (labels: string[]) => labels.map(value => ({ value, label: value }))
const metric = (id: string, label: string, formattedValue: string, delta?: number, history?: number[], tone?: BadgeTone): DashboardMetric => ({
  id, label, formattedValue, value: Number.parseFloat(formattedValue.replace(/^\$/, '')) || 0,
  trend: delta === undefined || !Number.isFinite(delta) ? undefined : { value: delta, suffix: '%' }, history, tone,
})
function chart<T extends { label: string }>(label: string, rows: readonly T[], series: readonly ChartSeries[],
  transform: (row: T, key: string) => number = (row, key) => Number(row[key as keyof T]), height = 260): CartesianChartProps {
  return {
    label, height, series, xScale: 'linear', xTicks: 5, showLegend: series.length > 1,
    xFormat: value => rows[Math.round(value)]?.label ?? '',
    data: rows.map((row, index) => ({ id: String(index), x: index, label: row.label,
      values: Object.fromEntries(series.map(({ key }) => [key, transform(row, key)])) })),
  }
}
function line(key: string, label: string, color: string, mark: ChartSeries['mark'] = 'line'): ChartSeries {
  return { key, label, color: 'var(--sy-astryx-color-data-categorical-' + color + ')', mark, curve: 'linear' }
}
const marketIndices = portfolio.marketIndices.map(item => ({ ...item, trend: chart(item.ticker + ' price trend',
  item.spark.map((value, index) => ({ label: String(index + 1), value })),
  [{ key: 'value', label: 'Price', mark: 'line', color: `var(--sy-astryx-color-${item.positive ? 'success' : 'error'})` }], undefined, 72) }))
const activeChart = chart('Active users', analytics.activeUsersData, [
  line('allUsers', 'All Users', 'blue', 'area'), line('desktop', 'Desktop', 'teal'), line('mobile', 'Mobile', 'orange'),
])
const activeMetrics = analytics.metrics.map((item, index) =>
  metric(item.label, item.label, item.value, Number.parseFloat(item.change), analytics.sparklines[index]))
const versions = [{ value: 'all', label: 'All' }, ...Object.entries(launch.PHASE_LABEL).map(([value, label]) => ({ value, label }))]
const filterPhase = (item: { phase: string }) => phase.value === 'all' || phase.value === item.phase
const workday = (day: number) => new Date(Date.UTC(2026, 3, 1 + day)).toISOString().slice(0, 10)
const compareDeltas = [['dd', 'd/d'], ['ww', 'w/w'], ['mm', 'm/m'], ['yy', 'y/y']] as const
const compareSummary = computed(() => [
  comparison.SEGMENT_OPTIONS.find(item => item.value === dimension.value)?.label,
  comparison.DEVICE_OPTIONS.find(item => item.value === device.value)?.label,
  comparison.RANGE_OPTIONS.find(item => item.value === period.value)?.label,
].filter(Boolean).join(' · '))
const monitorHosts = computed(() => monitor.HOST_ROWS.filter(row => row.environment === environment.value && (region.value === 'all' || row.region === region.value)))
type HealthStatus = 'healthy' | 'warning' | 'critical'
type UptimeStatus = 'operational' | 'degraded' | 'down'
const uptimeDays = 90
const uptimeLabels: Record<UptimeStatus, string> = { operational: 'Operational', degraded: 'Partial degradation', down: 'Downtime' }
const severityRank: Record<HealthStatus, number> = { critical: 0, warning: 1, healthy: 2 }
const healthLabels: Record<HealthStatus, string> = { healthy: 'Healthy', warning: 'Degraded', critical: 'Down' }
const todayStatus: Record<HealthStatus, UptimeStatus> = { healthy: 'operational', warning: 'degraded', critical: 'down' }
const environmentRisk = { production: 1, staging: 1.6, development: 3 }
const healthRisk: Record<HealthStatus, number> = { healthy: 1, warning: 3.5, critical: 7 }
const dayUptime: Record<UptimeStatus, number> = { operational: 100, degraded: 98.4, down: 82 }
function hashNoise(index: number, seed: number) {
  const value = Math.sin(index * 127.1 + seed * 311.7) * 43758.5453
  return value - Math.floor(value)
}
function buildUptime(service: string, status: HealthStatus) {
  let seed = 7
  for (let index = 0; index < service.length; index++) seed = (seed * 31 + service.charCodeAt(index)) % 9973
  const risk = environmentRisk[environment.value] * healthRisk[status]
  const downCount = Math.round(uptimeDays * Math.min(.09, .005 * risk) * (.6 + .8 * hashNoise(seed, 3.7)))
  const degradedCount = Math.round(uptimeDays * Math.min(.32, .02 * risk) * (.6 + .8 * hashNoise(seed, 5.9)))
  const ranked = Array.from({ length: uptimeDays }, (_, index) => index).sort((a, b) => hashNoise(b, seed) - hashNoise(a, seed))
  const days: UptimeStatus[] = Array(uptimeDays).fill('operational')
  for (const index of ranked.slice(0, downCount)) days[index] = 'down'
  for (const index of ranked.slice(downCount, downCount + degradedCount)) days[index] = 'degraded'
  days[uptimeDays - 1] = todayStatus[status]
  const cleanDay = dayUptime.operational - .02 - hashNoise(seed, 11.3) * .06
  const uptime = days.reduce((total, day, index) => total + (day === 'operational'
    ? cleanDay - hashNoise(index, seed + 1) * .02 : dayUptime[day]), 0) / uptimeDays
  const degraded = days.filter(day => day === 'degraded').length
  const down = days.filter(day => day === 'down').length
  const summary = degraded || down ? `${degraded} degraded ${degraded === 1 ? 'day' : 'days'}, ${down} with downtime.` : 'no incidents.'
  return { service, status, days, uptime, summary: `${uptimeDays}-day uptime for ${service}: ${summary}` }
}
const serviceUptime = computed(() => {
  const worst = new Map<string, HealthStatus>()
  for (const { service, status: value } of monitorHosts.value) {
    const previous = worst.get(service)
    const status = value as HealthStatus
    if (previous === undefined || severityRank[status] < severityRank[previous]) worst.set(service, status)
  }
  return [...worst].sort(([a], [b]) => a.localeCompare(b)).map(([service, status]) => buildUptime(service, status))
})
const monitorContext = computed(() => [monitor.ENV_OPTIONS.find(item => item.value === environment.value)?.label,
  monitor.REGION_OPTIONS.find(item => item.value === region.value)?.label].filter(Boolean).join(' · '))
function uptimeDayLabel(index: number) {
  const ago = uptimeDays - 1 - index
  return ago === 0 ? 'Today' : ago === 1 ? 'Yesterday' : `${ago} days ago`
}
const alerts = ref(monitor.ALERTS.map(alert => ({ ...alert })))
function setAlertState(id: string, state: string) {
  alerts.value = alerts.value.map(alert => alert.id === id ? { ...alert, state } : alert)
  toast({ body: id + ' ' + state })
}

const snapshot = computed<DashboardSnapshot>(() => {
  if (isMonitor.value) {
    const points = monitor.SERIES[monitorPeriod.value].points
    const latencyFactor = monitor.ENV_LATENCY_FACTOR[environment.value]
    const trafficFactor = monitor.ENV_FACTOR[environment.value]
    const traffic = [
      { region: 'us-east-1', series: line('useast', 'us-east-1', 'blue', 'area') },
      { region: 'us-west-2', series: line('uswest', 'us-west-2', 'orange', 'area') },
      { region: 'eu-west-1', series: line('euwest', 'eu-west-1', 'teal', 'area') },
    ].filter(item => region.value === 'all' || region.value === item.region).map(item => item.series)
    if (region.value === 'ap-southeast-1') traffic.push(line('ap', region.value, 'purple', 'area'))
    return {
      metrics: monitor.KPI_BY_ENV[environment.value].map(item => ({
        ...metric(item.key, item.label, item.value, Number.parseFloat(item.delta), monitor.SPARKLINES[item.key as keyof typeof monitor.SPARKLINES], statusTone(item.status)),
        description: item.statusLabel,
      })),
      charts: [
        chart('Response latency', points, [line('p50', 'p50', 'blue'), line('p95', 'p95', 'orange'), line('p99', 'p99', 'purple')],
          (row, key) => Math.round(Number(row[key as keyof typeof row]) * latencyFactor)),
        chart('Request volume by region', points, traffic, (row, key) =>
          Math.round((key === 'ap' ? row.euwest * .79 : Number(row[key as keyof typeof row])) * trafficFactor)),
      ],
    }
  }
  if (isFunnel.value) return {
    metrics: funnel.KPIS[segment.value].map(item => metric(item.key, item.label, item.value, item.delta, undefined,
      item.delta * (item.higherIsBetter ? 1 : -1) >= 0 ? 'success' : 'warning')),
    charts: [chart('Conversion over time', funnel.TREND, [
      line('signup', 'Visit → signup', 'blue'), line('activate', 'Signup → activation', 'teal'), line('subscribe', 'Activation → paid', 'purple'),
    ])],
    funnel: funnel.FUNNEL_STAGES.map(stage => ({
      id: stage.key, label: stage.label, count: Math.round(stage.users[segment.value] * funnel.WINDOW_FACTOR[funnelPeriod.value]),
    })),
    cohorts: { periods: Array.from({ length: funnel.MAX_WEEKS }, (_, index) => 'W' + index),
      rows: funnel.COHORTS.map(cohort => ({ id: cohort.label, label: cohort.label + ' · ' + number.format(cohort.size),
        rates: cohort.retention.map(value => value / 100) })) },
  }
  if (isComparison.value) {
    const choices = [['mobile', 'Mobile', 'blue'], ['desktop', 'Desktop', 'teal'], ['tablet', 'Tablet', 'orange']]
    return {
      metrics: comparison.OVERVIEW_METRICS.map(item => ({
        ...metric(item.key, item.label, item.value, undefined, item.spark.map(point => point.v)),
        chartPlacement: 'inline',
        comparisons: compareDeltas.map(([name, label]) => ({ id: name, label, value: item.deltas[name], suffix: '%' })),
      })),
      charts: [chart('Active users by device', comparison.ACTIVE_TREND.slice(-Number.parseInt(period.value, 10)),
        choices.filter(([key]) => device.value === 'all' || key === device.value).map(([key, label, color]) => line(key, label, color, 'area')))],
      rows: comparison.ACQUISITION.map(item => ({ id: item.id, label: item.channel, value: number.format(item.users),
        progress: item.share, context: (item.delta > 0 ? '+' : '') + item.delta + '%' })),
    }
  }
  if (isPortfolio.value) return {
    metrics: portfolio.metrics.map(item => ({ ...metric(item.label, item.label, item.value), description: item.change })),
    charts: [chart('Portfolio Value', portfolio.portfolioData.slice(-(portfolioDays[portfolioRange.value] ?? portfolio.portfolioData.length)),
      [line('value', 'Portfolio value', 'blue', 'area')], undefined, 300)],
    rows: portfolio.topAssets.map(item => ({ id: item.ticker, label: item.name, value: item.value, context: item.change })),
  }
  if (isProgress.value) return {
    metrics: [],
    charts: [chart('Scope burndown', launch.BURNDOWN, [
      line('actual', 'Actual remaining', 'blue'), { key: 'ideal', label: 'Ideal burndown', mark: 'line', dashed: true, color: 'var(--sy-astryx-color-data-neutral)' },
    ])],
    completion: launch.TASK_STATUS.map(item => ({ id: item.key, label: item.label, value: item.points, color: item.color })),
    schedule: { marker: workday(launch.PROJECT_DAY), items: launch.MILESTONES.filter(filterPhase).map(item => ({
      id: item.id, label: item.name, start: workday(item.start), end: workday(item.end),
    })) },
    rows: launch.WORKSTREAMS.filter(filterPhase).map(item => ({ id: item.id, label: item.name,
      value: launch.RAG_LABEL[item.status as keyof typeof launch.RAG_LABEL], progress: item.percent,
      context: item.owner + ' · ' + item.due, tone: statusTone(item.status) })),
    notes: launch.RISKS.filter(filterPhase).map(item => ({ id: item.id, title: item.title, body: item.detail, tone: statusTone(item.severity) })),
  }
  if (isScorecard.value) return {
    metrics: scorecard.KPIS.map(item => {
      const delta = item.delta[reviewPeriod.value]
      return metric(item.key, item.label, item.value, delta, undefined, delta * (item.higherIsBetter ? 1 : -1) >= 0 ? 'success' : 'warning')
    }),
    charts: scorecard.TRENDS.map(item => chart(item.title, item.data, [
      { key: 'current', label: 'Current', color: item.color, mark: item.kind === 'area' ? 'area' : 'line' },
      { key: 'prior', label: 'Prior', color: 'var(--sy-astryx-color-data-neutral)', mark: 'line', dashed: true },
    ])),
    rows: scorecard.OKRS.map(item => ({ id: item.objective, label: item.objective,
      value: item.actual + item.unit + ' / ' + item.target + item.unit, progress: item.actual / item.target * 100, context: item.owner })),
    notes: scorecard.NARRATIVE[reviewPeriod.value].map(item => ({ id: item.title, title: item.title, body: item.detail,
      tone: statusTone(item.status) })),
  }
  return { metrics: activeMetrics }
})

const pageColumns: TableColumn<(typeof analytics.topPagesData)[number]>[] = [
  { key: 'page', value: row => row.page, label: 'Page', rowHeader: true }, { key: 'views', value: row => row.views, label: 'Views', sortable: true, align: 'end' },
  { key: 'newUsers', value: row => row.newUsers, label: 'New users', sortable: true, align: 'end' }, { key: 'avgTime', value: row => row.avgTime, label: 'Avg. time' }, { key: 'exits', value: row => row.exits, label: 'Exits' },
]
const eventColumns: TableColumn<(typeof analytics.topEventsData)[number]>[] = [
  { key: 'event', value: row => row.event, label: 'Event', rowHeader: true }, { key: 'count', value: row => row.count, label: 'Count', sortable: true },
  { key: 'users', value: row => row.users, label: 'Users', sortable: true }, { key: 'newUsers', value: row => row.newUsers, label: 'New users', sortable: true },
]
const stockColumns: TableColumn<(typeof portfolio.trendingStocks)[number]>[] = [
  { key: 'ticker', value: row => row.ticker, label: 'Symbol', rowHeader: true }, { key: 'price', value: row => row.price, label: 'Price', sortable: true },
  { key: 'dailyPts', value: row => row.dailyPts, label: 'Change', sortable: true }, { key: 'dailyPct', value: row => row.dailyPct, label: 'Change %', sortable: true },
  { key: 'weekChg', value: row => row.weekChg, label: 'Week change', sortable: true },
]
const hostColumns: TableColumn<(typeof monitor.HOST_ROWS)[number]>[] = [
  { key: 'service', value: row => row.service, label: 'Service', rowHeader: true }, { key: 'region', value: row => row.region, label: 'Region' },
  { key: 'instances', value: row => row.instances, label: 'Instances' }, { key: 'rpm', value: row => row.rpm, label: 'Requests/min' }, { key: 'p99', value: row => row.p99, label: 'p99 (ms)' }, { key: 'status', value: row => row.status, label: 'Status' },
]
const incidentRows = ref(incidents.INCIDENTS.map(item => ({ ...item, timeline: [...item.timeline] })))
const activeIncident = ref(incidentRows.value[0]?.id)
const currentIncident = computed(() => incidentRows.value.find(item => item.id === activeIncident.value))
const incidentStatus = incidents.STATUS_ORDER.map(id => ({ id, label: incidents.STATUS_LABEL[id as keyof typeof incidents.STATUS_LABEL],
  tone: statusTone(id) })) satisfies IncidentStatus[]
const statusChange = computed(() => currentIncident.value && incidents.NEXT_STATUS[currentIncident.value.status as keyof typeof incidents.NEXT_STATUS])
const statusAction = computed(() => currentIncident.value && incidents.NEXT_ACTION_LABEL[currentIncident.value.status as keyof typeof incidents.NEXT_ACTION_LABEL])
const incidentItems = computed(() => incidentRows.value.map(item => ({
  id: item.id, title: item.title, status: item.status, severity: item.severity.toUpperCase(), tone: item.severity === 'sev1' ? 'danger' as const : 'warning' as const,
  time: item.startedAt, searchText: item.service + ' ' + item.commander + ' ' + item.impact,
  details: [{ id: 'service', label: 'Service', value: item.service }, { id: 'severity', label: 'Severity', value: item.severity.toUpperCase() },
    { id: 'commander', label: 'Commander', value: item.commander }, { id: 'impact', label: 'Impact', value: item.impact }],
})))
function advanceIncident() {
  const item = currentIncident.value
  const next = statusChange.value
  if (!item || !next) return
  item.status = next
  item.timeline.push({ at: new Date().toISOString(), label: incidents.STATUS_LABEL[next as keyof typeof incidents.STATUS_LABEL],
    detail: 'Status updated in the incident console.' })
}
function escalate() {
  if (!currentIncident.value) return
  const { id } = currentIncident.value
  confirm({ title: 'Escalate incident?', description: id, confirmLabel: 'Escalate',
    onConfirm: () => toast({ body: 'Demo: ' + id + ' would be escalated' }) })
}
function action(title: string) {
  toast({ body: 'Demo: ' + title })
}
</script>

<template>
  <SIncidentConsole v-if="kind === 'incident-console'" v-model:selected="activeIncident" title="Incidents" locale="en-US"
    :items="incidentItems" :statuses="incidentStatus" :extra-fields="[{ key: 'service', type: 'enum', label: 'Service', options: incidents.SERVICE_VALUES }]"
    :get-extra-field="item => incidentRows.find(row => row.id === item.id)?.service">
    <template #actions><SButton label="Declare incident" @click="action('a new incident would be declared here')" /></template>
    <template #inspector>
      <SStack v-if="currentIncident" direction="vertical" :gap="16">
        <SStack direction="horizontal" :gap="8" wrap>
          <SButton v-if="statusChange" :label="statusAction" variant="primary" size="sm" @click="advanceIncident" />
          <SButton label="Escalate" variant="secondary" size="sm" @click="escalate" />
        </SStack>
        <SHeading :level="3">Timeline</SHeading>
        <STimeline label="Incident timeline">
          <STimelineItem v-for="event in currentIncident.timeline" :key="event.at" :datetime="event.at"
            :time-label="new Date(event.at).toISOString().slice(11, 16) + ' UTC'" :title="event.label" :description="event.detail" />
        </STimeline>
      </SStack>
      <Confirm />
    </template>
  </SIncidentConsole>
  <SDashboard v-else :title="titles[kind] ?? titles.dashboard" :snapshot="snapshot" locale="en-US"
    :description="isComparison ? compareSummary : isScorecard ? scorecard.PERIOD_SUBTITLE[reviewPeriod] : undefined"
    :sticky-filters="isComparison" :notes-max-height="isMonitor ? '42rem' : undefined" :chart-layout="isScorecard ? 'grid' : 'stack'"
    :labels="{ rows: isProgress ? 'Workstreams' : isScorecard ? 'Goal attainment' : isComparison ? 'Acquisition channels' : 'Top holdings',
      notes: isProgress ? 'Blockers & risks' : isMonitor ? 'Active alerts' : 'What changed & why', completion: 'Overall progress',
      schedule: 'Milestone timeline', funnel: 'Conversion funnel', cohorts: 'Weekly retention cohorts' }">
    <template v-if="isMonitor" #subtitle>
      <SStack direction="horizontal" :gap="6" align="center">
        <SStatusDot tone="success" label="Live" pulse tooltip="Auto-refreshing every 30s" />
        <SText type="supporting">Updated <STimestamp value="2026-06-30T21:15:00Z" format="relative" type="inherit" /></SText>
      </SStack>
    </template>
    <template v-if="isMonitor || isComparison || isFunnel || isProgress || isScorecard || isPortfolio" #filters>
      <SStack direction="horizontal" :gap="8" align="end" wrap>
        <SSegment v-if="isMonitor || isFunnel || isScorecard" :model-value="period" size="sm"
          :items="options(isMonitor ? ['1h', '1d', '7d'] : isFunnel ? ['7d', '30d', '90d'] : ['WoW', 'MoM', 'QoQ'])"
          :label="isMonitor ? 'Time window' : isFunnel ? 'Funnel window' : 'Comparison period'" @update:model-value="period = $event ?? period" />
        <SSelect v-if="isComparison" v-model="period" label="Date range" :options="comparison.RANGE_OPTIONS" />
        <SSelect v-if="isMonitor || isComparison || isFunnel" v-model="dimension" :label="isMonitor ? 'Environment' : 'Segment'"
          :options="isMonitor ? monitor.ENV_OPTIONS : isComparison ? comparison.SEGMENT_OPTIONS : funnel.SEGMENT_OPTIONS" />
        <SSelect v-if="isMonitor" v-model="region" label="Region" :options="monitor.REGION_OPTIONS" />
        <SSelect v-if="isComparison" v-model="device" label="Device" :options="comparison.DEVICE_OPTIONS" />
        <SSegment v-if="isProgress" :model-value="phase" label="Release phase" :items="versions" size="sm" @update:model-value="phase = $event ?? 'all'" />
        <SSelect v-if="isPortfolio" v-model="portfolioRange" label="Time range" :options="options(portfolioRanges)" hide-label />
        <SButton v-if="!isMonitor && !isPortfolio" :label="isProgress ? 'Export status' : 'Export'" variant="secondary"
          icon="template:arrow-down-tray" @click="action('the current report would be exported here')" />
      </SStack>
    </template>
    <template v-if="kind === 'dashboard'" #before-metrics>
      <SStack direction="vertical" :gap="16">
        <SStack direction="horizontal" justify="between" align="center">
          <SHeading :level="3">Active users</SHeading>
          <SButton label="Reload" variant="secondary" icon="template:arrow-path" @click="action('the active-users data would reload here')" />
        </SStack>
        <SComposedChart v-bind="activeChart" />
      </SStack>
    </template>
    <template v-if="isMonitor" #rail>
      <SStack direction="vertical" :gap="12">
        <SCard v-for="alert in alerts" :key="alert.id" :padding="12">
          <SStack direction="vertical" :gap="6">
            <SText type="body" weight="semibold">{{ alert.title }}</SText>
            <SText type="supporting">{{ alert.service }} · {{ alert.id }}</SText>
            <SStack direction="horizontal" :gap="4" align="center" wrap>
              <SBadge :tone="statusTone(alert.severity)">{{ alert.severity }}</SBadge>
              <SBadge>{{ alert.state }}</SBadge>
              <SButton v-if="alert.state === 'firing'" label="Acknowledge" variant="secondary" size="sm" @click="setAlertState(alert.id, 'acknowledged')" />
              <SButton v-else-if="alert.state === 'acknowledged'" label="Resolve" variant="secondary" size="sm" @click="setAlertState(alert.id, 'resolved')" />
            </SStack>
          </SStack>
        </SCard>
        <SCard :padding="16">
          <SHeading :level="3">Service breakdown</SHeading>
          <SText type="supporting">{{ monitorContext }}</SText>
          <SText v-if="!monitorHosts.length" type="supporting">No services in this view</SText>
          <STable v-else :rows="monitorHosts" :columns="hostColumns" :row-key="row => row.id" label="Service breakdown" />
        </SCard>
      </SStack>
    </template>
    <SStack v-if="kind === 'dashboard' || isComparison" direction="vertical" :gap="16">
      <SSeparator v-if="!isComparison" />
      <SStack direction="horizontal" justify="between" align="center" wrap>
        <SHeading :level="3">{{ isComparison ? 'Audience demographics' : 'Demographics' }}</SHeading>
        <SButton v-if="!isComparison" label="View more" variant="secondary" @click="action('the full demographics breakdown would open here')" />
      </SStack>
      <div class="astryx-dashboard-breakdown">
        <SCard v-for="group in isComparison ? [{ label: 'Age', rows: comparison.AGE_DATA }, { label: 'Gender', rows: comparison.GENDER_DATA },
          { label: 'Device', rows: comparison.DEVICE_DATA }] : [{ label: 'Region', rows: analytics.regionData }, { label: 'Role', rows: analytics.roleData }]"
          :key="group.label" :padding="16">
          <SHeading :level="4">{{ group.label }}</SHeading>
          <div class="astryx-dashboard-distribution" role="img" :aria-label="group.rows.map(row => row.label + ' ' + row.value + '%').join(', ')">
            <span v-for="row in group.rows" :key="row.label" :style="{ flex: row.value, background: row.color }" />
          </div>
          <SStack direction="horizontal" :gap="8" wrap>
            <SText v-for="row in group.rows" :key="row.label" type="supporting">{{ row.label }} {{ row.value }}%</SText>
          </SStack>
        </SCard>
      </div>
    </SStack>
    <SStack v-if="kind === 'dashboard'" direction="vertical" :gap="16">
      <SSeparator />
      <SStack direction="horizontal" justify="between" align="center" wrap>
        <SHeading :level="3">Engagement</SHeading>
        <SButton label="View more" variant="secondary" @click="action('the full engagement report would open here')" />
      </SStack>
      <div class="astryx-dashboard-breakdown">
        <SCard :padding="12"><SHeading :level="4">Top pages</SHeading><STable :rows="analytics.topPagesData" :columns="pageColumns" :row-key="row => row.id" label="Top pages" /></SCard>
        <SCard :padding="12"><SHeading :level="4">Top events</SHeading><STable :rows="analytics.topEventsData" :columns="eventColumns" :row-key="row => row.id" label="Top events" /></SCard>
      </div>
    </SStack>
    <SStack v-if="isPortfolio" direction="vertical" :gap="16">
      <SSeparator />
      <SStack direction="horizontal" justify="between" align="start" wrap>
        <div><SHeading :level="2">Market Today</SHeading><SText type="supporting">Past 24 hours</SText></div>
        <SButton variant="secondary" label="View more" @click="action('the full market overview would open here')" />
      </SStack>
      <div class="astryx-dashboard-breakdown">
        <SCard v-for="item in marketIndices" :key="item.ticker" :padding="12">
          <SStack direction="vertical" :gap="4">
            <SHeading :level="4">{{ item.name }}</SHeading><SText type="supporting">{{ item.ticker }}</SText>
            <SText type="large" weight="bold">{{ item.price }}</SText><SBadge :tone="item.positive ? 'success' : 'danger'">{{ item.change }}</SBadge>
            <SComposedChart v-bind="item.trend" sparkline :axes="false" :grid="false" :show-data="false" />
          </SStack>
        </SCard>
      </div>
      <SCard :padding="12"><SHeading :level="3">Trending Stocks</SHeading>
        <STable :rows="portfolio.trendingStocks" :columns="stockColumns" :row-key="row => row.id" label="Trending Stocks" />
      </SCard>
    </SStack>
    <SStack v-if="isMonitor" direction="vertical" :gap="24">
      <SSeparator />
      <SStack direction="horizontal" :gap="12" justify="between" align="center" wrap>
        <div><SHeading :level="2">All services</SHeading>
          <SText type="supporting">Daily uptime over the last {{ uptimeDays }} days · {{ monitorContext }}</SText></div>
        <SStack direction="horizontal" :gap="16" align="center" wrap>
          <SText v-for="(label, state) in uptimeLabels" :key="state" type="supporting">
            <span class="astryx-uptime-legend" :data-state="state" />{{ label }}
          </SText>
        </SStack>
      </SStack>
      <SCard :padding="24">
        <SText v-if="!serviceUptime.length" type="supporting">No services in this view</SText>
        <SStack v-else direction="vertical" :gap="24">
          <template v-for="(service, index) in serviceUptime" :key="service.service">
            <SSeparator v-if="index" />
            <SStack direction="vertical" :gap="8">
              <SStack direction="horizontal" :gap="12" justify="between" align="center">
                <SStack direction="horizontal" :gap="8" align="center">
                  <SStatusDot :tone="statusTone(service.status)" :label="healthLabels[service.status]" :pulse="service.status === 'critical'" />
                  <SHeading :level="4">{{ service.service }}</SHeading>
                </SStack>
                <SText type="supporting">{{ service.uptime.toFixed(2) }}% uptime</SText>
              </SStack>
              <div class="astryx-uptime-strip" role="img" :aria-label="service.summary">
                <span v-for="(day, dayIndex) in service.days" :key="dayIndex" :data-state="day" :title="`${uptimeDayLabel(dayIndex)} — ${uptimeLabels[day]}`" />
              </div>
            </SStack>
          </template>
        </SStack>
      </SCard>
    </SStack>
  </SDashboard>
</template>

<style scoped>
.astryx-dashboard-breakdown {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
  gap: var(--sy-astryx-spacing-4);
}
.astryx-dashboard-breakdown > * { min-width: 0; }
.astryx-dashboard-distribution {
  display: flex;
  min-width: 0;
  height: 12px;
  gap: 2px;
  margin-block: 12px;
  border-radius: var(--sy-astryx-radius-element);
  overflow: hidden;
}
.astryx-uptime-strip { display: flex; gap: 2px; overflow-x: auto; overscroll-behavior-x: contain; scrollbar-width: thin; }
.astryx-uptime-strip > span { flex: 1 0 0; min-width: 3px; height: 30px; }
.astryx-uptime-legend { display: inline-block; width: 8px; height: 8px; border-radius: 100%; margin-inline-end: 6px; }
[data-state='operational'] { background: var(--sy-astryx-color-success); }
[data-state='degraded'] { background: var(--sy-astryx-color-warning); }
[data-state='down'] { background: var(--sy-astryx-color-error); }
</style>
