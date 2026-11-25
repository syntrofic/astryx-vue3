<script setup lang="ts">
/**
 * 官方模板：`dashboard`（Analytics Dashboard）
 * 来源：`@astryxdesign/cli@0.7.17` → `assets/templates/pages/dashboard/page.tsx`（850 行）
 *
 * Vue 差异（详见 docs/templates.md）：
 * - 图表使用 Vue、SVG 和 CSS 绘制，保留 CLI 示例数据、坐标轴与探查交互。
 * - 数据用 `useLocale()` 派生的 locale 做 Intl 格式化，切换 i18n Provider 时数字
 *   格式实时变化（官方固定 en-US；见 docs/templates.md 的 i18n 演示说明）。
 */
import {h} from 'vue';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Layout, LayoutContent} from '@syntrofic/core/Layout';
import {Heading, Text} from '@syntrofic/core/Text';
import {Card} from '@syntrofic/core/Card';
import {Button} from '@syntrofic/core/Button';
import {ProgressBar} from '@syntrofic/core/ProgressBar';
import {Grid} from '@syntrofic/core/Grid';
import {
  Table,
  pixel,
  proportional,
} from '@syntrofic/core/Table';
import type {TableColumn} from '@syntrofic/core/Table';
import {Divider} from '@syntrofic/core/Divider';
import {Link} from '@syntrofic/core/Link';
import {Icon} from '@syntrofic/core/Icon';
import {ArrowDownIcon, ArrowUpIcon, RefreshIcon, StopSolidIcon} from '../shared/templateIcons';
import {useToast} from '@syntrofic/core/Toast';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import {useLocale} from '@syntrofic/core/i18n';
import {
  metrics,
  regionData,
  roleData,
  sparklines,
  topEventsData,
  topEventsMaxCount,
  topPagesData,
  topPagesMaxViews,
} from './dashboardData';
import type {EventRow, PageRow, SliceData} from './dashboardData';
import ActiveUsersChart from './ActiveUsersChart.vue';
import DashboardSparkline from './DashboardSparkline.vue';

const showToast = useToast();
const locale = useLocale();

// ============= TABLE CARDS =============

const topPagesColumns: TableColumn<PageRow>[] = [
  {key: 'page', header: 'Page', width: pixel(160)},
  {
    key: 'views',
    header: 'Views',
    width: proportional(1),
    renderCell: (item: PageRow) =>
      h(VStack, {gap: 1}, () => [
        h(ProgressBar, {
          value: item.views,
          max: topPagesMaxViews,
          label: `${item.page} views`,
          isLabelHidden: true,
        }),
        h(
          Text,
          {type: 'supporting'},
          () => `${Number(item.views).toLocaleString(locale.value)} views`,
        ),
      ]),
  },
  {key: 'newUsers', header: 'New Users', width: pixel(120)},
  {key: 'avgTime', header: 'Avg. Time', width: pixel(120)},
];

const topEventsColumns: TableColumn<EventRow>[] = [
  {key: 'event', header: 'Event', width: pixel(160)},
  {
    key: 'count',
    header: 'Count',
    width: proportional(1),
    renderCell: (item: EventRow) =>
      h(VStack, {gap: 1}, () => [
        h(ProgressBar, {
          value: item.count,
          max: topEventsMaxCount,
          label: `${item.count}`,
          isLabelHidden: true,
        }),
        h(
          Text,
          {type: 'supporting'},
          () => Number(item.count).toLocaleString(locale.value),
        ),
      ]),
  },
  {
    key: 'users',
    header: 'Users',
    width: pixel(120),
    renderCell: (item: EventRow) =>
      Number(item.users).toLocaleString(locale.value),
  },
  {
    key: 'newUsers',
    header: 'New Users',
    width: pixel(120),
    renderCell: (item: EventRow) =>
      Number(item.newUsers).toLocaleString(locale.value),
  },
];

// ============= STACKED BAR =============

const sliceTotal = (data: SliceData[]): number =>
  data.reduce((sum, item) => sum + item.value, 0);

const demographicCards = [
  {title: 'Region', data: regionData, total: sliceTotal(regionData)},
  {title: 'Role', data: roleData, total: sliceTotal(roleData)},
];
</script>

<template>
  <Layout height="fill">
    <template #content>
      <LayoutContent role="main" :padding="6">
        <VisuallyHidden as="h1">Dashboard</VisuallyHidden>
        <VStack :gap="6">
          <!-- Active Users -->
          <VStack :gap="6">
            <HStack h-align="between" vAlign="center">
              <Heading :level="3" :accessibility-level="2">
                Active users
              </Heading>
              <Button
                label="Reload"
                variant="secondary"
                size="md"
                @click="
                  showToast({
                    body: 'Demo: the active-users data would reload here',
                    uniqueID: 'reload-active-users',
                  })
                ">
                <template #icon>
                  <Icon :icon="RefreshIcon" size="sm" />
                </template>
              </Button>
            </HStack>

            <ActiveUsersChart />
          </VStack>

          <!-- Metric Cards -->
          <Grid :columns="{minWidth: 320, max: 2, repeat: 'fit'}" :gap="4">
            <Grid
              v-for="start in [0, 2]"
              :key="start"
              :columns="{minWidth: 240, max: 2, repeat: 'fit'}"
              :gap="4">
              <Card v-for="(metric, index) in metrics.slice(start, start + 2)" :key="metric.label">
                <VStack :gap="2">
                  <Heading :level="4" :accessibility-level="3">
                    {{ metric.label }}
                  </Heading>
                  <HStack :gap="2" vAlign="center">
                    <Heading :level="2" :accessibility-level="4">
                      {{ metric.value }}
                    </Heading>
                    <HStack :gap="1" vAlign="center">
                      <Icon
                        v-if="metric.positive"
                        :icon="ArrowUpIcon"
                        size="xsm"
                        color="success" />
                      <Icon v-else :icon="ArrowDownIcon" size="xsm" color="error" />
                      <Text type="body" color="secondary">
                        {{ metric.change }}
                      </Text>
                    </HStack>
                  </HStack>
                  <Text type="supporting" color="secondary">
                    Last 30 days vs. Previous
                  </Text>
                  <DashboardSparkline :data="sparklines[start + index] ?? []" />
                </VStack>
              </Card>
            </Grid>
          </Grid>

          <Divider />

          <!-- Demographics -->
          <HStack h-align="between" vAlign="center">
            <Heading :level="3" :accessibility-level="2">
              Demographics
            </Heading>
            <Button
              label="View more"
              variant="secondary"
              size="md"
              @click="
                showToast({
                  body: 'Demo: the full demographics breakdown would open here',
                  uniqueID: 'more-demographics',
                })
              " />
          </HStack>
          <Grid :columns="{minWidth: 320, max: 2, repeat: 'fit'}" :gap="4">
            <Card v-for="card in demographicCards" :key="card.title">
              <VStack :gap="4">
                <Heading :level="4" :accessibility-level="3">
                  {{ card.title }}
                </Heading>
                <div class="tpl-demographic-bar" aria-hidden="true">
                  <span v-for="slice in card.data" :key="slice.label"
                    :style="{flexBasis: `${100 * slice.value / card.total}%`, background: slice.color}" />
                </div>
                <HStack :gap="4" wrap="wrap">
                  <VStack v-for="slice in card.data" :key="slice.label" :gap="0">
                    <HStack :gap="2" vAlign="center">
                      <Icon :icon="StopSolidIcon" size="xsm" :style="{color: slice.color}" />
                      <Text type="supporting">{{ slice.label }}</Text>
                    </HStack>
                    <Text type="supporting" color="secondary">
                      {{ slice.value }} - {{ (100 * slice.value / card.total).toFixed(2) }}%
                    </Text>
                  </VStack>
                </HStack>
              </VStack>
            </Card>
          </Grid>

          <Divider />

          <!-- Engagement -->
          <HStack h-align="between" vAlign="center">
            <Heading :level="3" :accessibility-level="2">
              Engagement
            </Heading>
            <Button
              label="View more"
              variant="secondary"
              size="md"
              @click="
                showToast({
                  body: 'Demo: the full engagement report would open here',
                  uniqueID: 'more-engagement',
                })
              " />
          </HStack>
          <Grid :columns="{minWidth: 320, max: 2, repeat: 'fit'}" :gap="4">
            <Card>
              <HStack h-align="between" vAlign="center" :padding-block-end="6">
                <Heading :level="4" :accessibility-level="3">
                  Top pages
                </Heading>
                <Link href="#">All pages</Link>
              </HStack>
              <Table
                :data="topPagesData"
                :columns="topPagesColumns"
                id-key="id"
                density="compact"
                dividers="rows"
                has-hover />
            </Card>
            <Card>
              <HStack h-align="between" vAlign="center" :padding-block-end="6">
                <Heading :level="4" :accessibility-level="3">
                  Top events
                </Heading>
                <Link href="#">All events</Link>
              </HStack>
              <Table
                :data="topEventsData"
                :columns="topEventsColumns"
                id-key="id"
                density="compact"
                dividers="rows"
                has-hover />
            </Card>
          </Grid>
        </VStack>
      </LayoutContent>
    </template>
  </Layout>
</template>

<style>
@layer astryx-base {
  .tpl-demographic-bar {
    display: flex;
    height: 24px;
    overflow: hidden;
    border-radius: var(--radius-2, 4px);
  }


}
</style>
