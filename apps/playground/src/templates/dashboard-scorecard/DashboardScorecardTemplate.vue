<script setup lang="ts">
import {ref} from 'vue';
import {Avatar} from '@syntrofic/core/Avatar';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Divider} from '@syntrofic/core/Divider';
import {Grid} from '@syntrofic/core/Grid';
import {Icon} from '@syntrofic/core/Icon';
import {Layout, LayoutContent, LayoutHeader, LayoutPanel} from '@syntrofic/core/Layout';
import {ProgressBar} from '@syntrofic/core/ProgressBar';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {Timestamp} from '@syntrofic/core/Timestamp';
import {useToast} from '@syntrofic/core/Toast';
import {useMediaQuery} from '../shared/composables';
import DashboardLineChart from '../shared/DashboardLineChart.vue';
import {KPIS, NARRATIVE, OKRS, PERIOD_SUBTITLE, RAG_PROGRESS, TRENDS, okrRag, ragFor} from './data';
import type {Period} from './data';

const period = ref<Period>('WoW');
const periods: Period[] = ['WoW', 'MoM', 'QoQ'];
const isNarrow = useMediaQuery('(max-width: 1024px)');
const showToast = useToast();
const attainment = (actual: number, target: number) => Math.round(actual / target * 100);
const trends = TRENDS.map(trend => {
  const latest = trend.data[trend.data.length - 1];
  const delta = Math.round((latest.current - latest.prior) / latest.prior * 100);
  return {...trend, latest: latest.current, delta};
});
const onTrack = OKRS.filter(okr => attainment(okr.actual, okr.target) >= 90).length;

function exportReview() {
  showToast({body: 'Demo: this review would export here', uniqueID: 'export-review'});
}
</script>

<template>
  <Layout height="fill" :content-width="1440">
    <template #header>
      <LayoutHeader :padding="6" has-divider>
        <HStack :gap="3" v-align="center" h-align="between" wrap="wrap">
          <VStack :gap="1">
            <Heading :level="1">Weekly Business Review</Heading>
            <HStack :gap="2" v-align="center" wrap="wrap">
              <Text color="secondary">{{ PERIOD_SUBTITLE[period] }}</Text>
              <HStack :gap="2" v-align="center">
                <Text color="secondary">· Generated</Text>
                <Timestamp value="2026-06-30T08:00:00Z" format="date" type="body" color="secondary" />
              </HStack>
            </HStack>
          </VStack>
          <HStack :gap="3" wrap="wrap">
            <SegmentedControl label="Comparison period" :value="period" @update:value="period = $event as Period">
              <SegmentedControlItem v-for="option in periods" :key="option" :label="option" :value="option" />
            </SegmentedControl>
            <Button label="Export" variant="secondary" @click="exportReview" />
          </HStack>
        </HStack>
      </LayoutHeader>
    </template>
    <template #content>
      <LayoutContent role="main" :padding="6">
        <VStack :gap="10">
          <VStack v-if="isNarrow" :gap="6">
            <HStack :gap="3" v-align="center" wrap="wrap">
              <Heading :level="2">What changed &amp; why</Heading>
              <Text type="supporting" color="secondary">AI summary</Text>
            </HStack>
            <Card v-for="callout in NARRATIVE[period]" :key="callout.title" :padding="4">
              <HStack :gap="3">
                <Icon :icon="callout.status" />
                <VStack :gap="2">
                  <Heading :level="4" :accessibility-level="3">{{ callout.title }}</Heading>
                  <Text color="secondary">{{ callout.detail }}</Text>
                </VStack>
              </HStack>
            </Card>
          </VStack>
          <VStack :gap="6">
            <HStack :gap="3" v-align="center" wrap="wrap">
              <Heading :level="2">Scorecards</Heading>
              <Text type="supporting" color="secondary">Performance metrics</Text>
            </HStack>
            <div class="tpl-scorecard-metrics">
              <Card v-for="kpi in KPIS" :key="kpi.key" :padding="5">
                <VStack :gap="1">
                  <Text type="label" color="secondary">{{ kpi.label }}</Text>
                  <HStack :gap="4" v-align="center" wrap="wrap">
                    <Heading :level="2" :accessibility-level="3">{{ kpi.value }}</Heading>
                    <Text type="supporting" color="inherit" :data-rag="ragFor(kpi.delta[period], kpi.higherIsBetter)">
                      {{ kpi.delta[period] > 0 ? '↑ +' : kpi.delta[period] < 0 ? '↓ ' : '' }}{{ kpi.delta[period] }}%
                    </Text>
                  </HStack>
                </VStack>
              </Card>
            </div>
          </VStack>
          <VStack :gap="6">
            <HStack :gap="3" v-align="center" wrap="wrap">
              <Heading :level="2">Goal attainment</Heading>
              <Text type="supporting" color="secondary">{{ onTrack }} of {{ OKRS.length }} on track</Text>
            </HStack>
            <VStack v-for="(okr, index) in OKRS" :key="okr.objective" :gap="2">
              <Divider v-if="index" />
              <HStack h-align="between" v-align="center" :gap="3">
                <Heading :level="4" :accessibility-level="3">{{ okr.objective }}</Heading>
                <Text type="supporting" color="secondary">{{ attainment(okr.actual, okr.target) }}%</Text>
              </HStack>
              <ProgressBar :value="okr.actual" :max="okr.target" :variant="RAG_PROGRESS[okrRag(attainment(okr.actual, okr.target))]"
                :label="okr.objective" is-label-hidden />
              <HStack h-align="between" v-align="center" :gap="3">
                <HStack :gap="2" v-align="center">
                  <Avatar size="sm" :name="okr.owner.split('·')[0]?.trim() || okr.owner" />
                  <Text type="supporting" color="secondary">{{ okr.owner }}</Text>
                </HStack>
                <Text type="supporting" color="secondary">{{ okr.actual }}{{ okr.unit }} / {{ okr.target }}{{ okr.unit }} target</Text>
              </HStack>
            </VStack>
          </VStack>
          <VStack :gap="6">
            <HStack :gap="3" v-align="center" wrap="wrap">
              <Heading :level="2">Trends</Heading>
              <Text type="supporting" color="secondary">Current vs. prior period · trailing 12 weeks</Text>
            </HStack>
            <Grid :columns="{minWidth: 330, repeat: 'fit', max: TRENDS.length}" :gap="3">
              <Card v-for="trend in trends" :key="trend.key" :padding="5">
                <HStack :gap="2" h-align="between" v-align="center" wrap="wrap">
                  <Heading :level="3">{{ trend.title }}</Heading>
                  <Text type="supporting" color="secondary">
                    {{ trend.latest.toLocaleString('en-US') }}{{ trend.unit }} · {{ trend.delta > 0 ? '+' : '' }}{{ trend.delta }}% vs. prior
                  </Text>
                </HStack>
                <DashboardLineChart :label="trend.title" :height="200" :ticks="[0, 3, 7, 11]" :labels="trend.data.map(point => point.label)" :unit="trend.unit"
                  :series="[
                    {label: 'Prior period', color: 'var(--color-text-secondary)', values: trend.data.map(point => point.prior), dashed: true},
                    {label: 'Current period', color: trend.color, values: trend.data.map(point => point.current), area: trend.kind === 'area'},
                  ]" />
              </Card>
            </Grid>
          </VStack>
        </VStack>
      </LayoutContent>
    </template>
    <template v-if="!isNarrow" #end>
      <LayoutPanel :width="400" :padding="6" has-divider role="complementary" label="What changed and why">
        <VStack :gap="6">
          <HStack :gap="3" v-align="center" wrap="wrap">
            <Heading :level="2">What changed &amp; why</Heading>
            <Text type="supporting" color="secondary">AI summary</Text>
          </HStack>
          <Card v-for="callout in NARRATIVE[period]" :key="callout.title" :padding="4">
            <HStack :gap="3">
              <Icon :icon="callout.status" />
              <VStack :gap="2">
                <Heading :level="4" :accessibility-level="3">{{ callout.title }}</Heading>
                <Text color="secondary">{{ callout.detail }}</Text>
              </VStack>
            </HStack>
          </Card>
        </VStack>
      </LayoutPanel>
    </template>
  </Layout>
</template>

<style scoped>
[data-rag="green"] {color: var(--color-text-positive, var(--color-data-categorical-green));}
[data-rag="amber"] {color: var(--color-text-warning, var(--color-data-categorical-orange));}
[data-rag="red"] {color: var(--color-text-negative, var(--color-data-categorical-red));}
.tpl-scorecard-metrics {display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px;}
@media (min-width: 768px) {.tpl-scorecard-metrics {grid-template-columns: repeat(2, minmax(0, 1fr));}}
@media (min-width: 1200px) {.tpl-scorecard-metrics {grid-template-columns: repeat(3, minmax(0, 1fr));}}
</style>
