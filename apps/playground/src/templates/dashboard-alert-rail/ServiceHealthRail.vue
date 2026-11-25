<script setup lang="ts">
import {computed} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Divider} from '@syntrofic/core/Divider';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {StatusDot} from '@syntrofic/core/StatusDot';
import {Heading, Text} from '@syntrofic/core/Text';
import {Timestamp} from '@syntrofic/core/Timestamp';
import {Token} from '@syntrofic/core/Token';
import {ALERT_ORDER, ALERT_STATE_TOKEN, ALERTS, SEVERITY_RANK, STATUS_DOT, STATUS_LABEL} from './data';
import type {HostRow} from './data';

const props = defineProps<{rows: HostRow[]; context: string; sticky?: boolean}>();
const firing = ALERTS.filter(alert => alert.state === 'firing').length;
const alerts = ALERT_ORDER.flatMap(state => ALERTS.filter(alert => alert.state === state)
  .sort((a, b) => b.at.localeCompare(a.at)));
const services = computed(() => [...props.rows].sort((a, b) =>
  SEVERITY_RANK[a.status] - SEVERITY_RANK[b.status] || b.errorRate - a.errorRate));
</script>

<template>
  <VStack :gap="0">
    <section class="tpl-health-rail">
      <header :class="{'tpl-health-sticky': sticky}">
        <HStack :gap="3" v-align="center" h-align="between">
          <Heading :level="3" :accessibility-level="2">Active alerts</Heading>
          <Badge :label="firing + ' firing'" :variant="firing > 0 ? 'error' : 'neutral'" />
        </HStack>
        <Text type="supporting" color="secondary">{{ ALERTS.length }} in the last 24h · newest first</Text>
      </header>
      <div v-for="alert in alerts" :key="alert.id" class="tpl-health-rail-row">
        <StatusDot :variant="STATUS_DOT[alert.severity]" :label="alert.severity"
          :is-pulsing="alert.state === 'firing' && alert.severity === 'critical'" />
        <VStack :gap="1">
          <Text>{{ alert.title }}</Text>
          <Text type="supporting" color="secondary">{{ alert.service }}</Text>
        </VStack>
        <VStack :gap="1" h-align="end">
          <Token size="sm" :color="ALERT_STATE_TOKEN[alert.state].color" :label="ALERT_STATE_TOKEN[alert.state].label" />
          <Timestamp :value="alert.at" format="relative" color="secondary" />
        </VStack>
      </div>
    </section>
    <Divider />
    <section class="tpl-health-rail">
      <header :class="{'tpl-health-sticky': sticky}">
        <HStack :gap="3" v-align="center" h-align="between">
          <Heading :level="3" :accessibility-level="2">Service breakdown</Heading>
          <Badge :label="services.length" />
        </HStack>
        <Text type="supporting" color="secondary">{{ context }}</Text>
      </header>
      <Text v-if="!services.length" type="supporting" color="secondary" class="tpl-health-empty">No services match these filters.</Text>
      <div v-for="row in services" :key="row.id" class="tpl-health-rail-row">
        <StatusDot :variant="STATUS_DOT[row.status]" :label="STATUS_LABEL[row.status]" :is-pulsing="row.status === 'critical'" />
        <VStack :gap="1">
          <Text>{{ row.service }}</Text>
          <Text type="supporting" color="secondary">
            {{ row.region }} · {{ row.instances }} hosts · {{ row.rpm >= 1000 ? (row.rpm / 1000).toFixed(1) + 'k' : row.rpm }} rpm
          </Text>
        </VStack>
        <VStack :gap="1" h-align="end">
          <Text type="supporting">p99 {{ row.p99 }} ms</Text>
          <Badge :variant="row.errorRate >= 5 ? 'red' : row.errorRate >= 1.5 ? 'yellow' : 'green'"
            :label="row.errorRate + '% errors'" />
        </VStack>
      </div>
    </section>
  </VStack>
</template>

<style scoped>
.tpl-health-rail header {padding: 16px; background: var(--color-bg-page);}
.tpl-health-sticky {position: sticky; top: 0; z-index: 1;}
.tpl-health-rail-row {display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 12px 16px; border-top: 1px solid var(--color-border);}
.tpl-health-empty {display: block; padding: 16px;}
</style>
