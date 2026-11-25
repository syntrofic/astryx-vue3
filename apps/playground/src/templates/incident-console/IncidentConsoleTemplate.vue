<script setup lang="ts">
import {computed, ref, shallowRef, watch} from 'vue';
import {BottomSheet} from '@syntrofic/core/BottomSheet';
import {Button} from '@syntrofic/core/Button';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {Icon} from '@syntrofic/core/Icon';
import {Layout, LayoutContent, LayoutHeader, LayoutPanel} from '@syntrofic/core/Layout';
import {List, ListItem} from '@syntrofic/core/List';
import {PowerSearch, createPowerSearchConfig, type PowerSearchFilter} from '@syntrofic/core/PowerSearch';
import {ResizeHandle, useResizable} from '@syntrofic/core/Resizable';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {StatusDot} from '@syntrofic/core/StatusDot';
import {Heading, Text} from '@syntrofic/core/Text';
import {Timestamp} from '@syntrofic/core/Timestamp';
import {useToast} from '@syntrofic/core/Toast';
import {Token} from '@syntrofic/core/Token';
import {useMediaQuery} from '@syntrofic/core/composables';
import {settingsIcons} from '../shared/settingsIcons';
import IncidentInspector from './IncidentInspector.vue';
import {fieldDefs, INCIDENTS, NEXT_STATUS, SEVERITY_DOT, STATUS_LABEL, STATUS_ORDER, STATUS_TOKEN_COLOR, type Incident} from './incidentData';

const incidents = shallowRef(INCIDENTS);
const statusFilter = ref('all');
const isSheetOpen = ref(false);
const filters = shallowRef<PowerSearchFilter[]>([]);
const selectedId = ref(INCIDENTS[0].id);
const toast = useToast();
const {config, applyFilters} = createPowerSearchConfig(fieldDefs, 'Incidents');
const narrow = useMediaQuery('(max-width: 1024px)');
const inspector = useResizable({defaultSize: 380, minSize: 320, maxSize: 480});
const selected = computed(() => incidents.value.find(item => item.id === selectedId.value));
const openCount = computed(() => incidents.value.filter(item => item.status === 'investigating').length);
const visible = computed(() => {
  const searched = applyFilters(filters.value, incidents.value);
  return statusFilter.value === 'all' ? searched : searched.filter(item => item.status === statusFilter.value);
});
const groups = computed(() => STATUS_ORDER.map(status => ({
  status,
  items: visible.value.filter(item => item.status === status),
})).filter(group => group.items.length > 0));

watch(narrow, value => {if (!value) isSheetOpen.value = false;});

function select(id: string) {
  selectedId.value = id;
  if (narrow.value) isSheetOpen.value = true;
}
function advance(id: string) {
  incidents.value = incidents.value.map(item => item.id === id ? {...item, status: NEXT_STATUS[item.status]} : item);
}
function escalate(item: Incident) {
  toast({
    body: `Demo: escalating ${item.id} to the next on-call tier would start here`,
    uniqueID: `escalate-${item.id}`,
  });
}
function declareIncident() {
  toast({body: 'Demo: declaring an incident would open here', uniqueID: 'declare-incident'});
}
</script>

<template>
  <Layout height="fill">
    <template #header>
      <LayoutHeader has-divider>
        <HStack :gap="3" v-align="center" wrap="wrap">
          <StackItem size="fill">
            <HStack :gap="2" v-align="center">
              <Heading :level="1">Incidents</Heading>
              <Text type="supporting" color="secondary">{{ openCount }} investigating</Text>
            </HStack>
          </StackItem>
          <SegmentedControl label="Filter by status" v-model:value="statusFilter" size="sm">
            <SegmentedControlItem label="All" value="all" />
            <SegmentedControlItem v-for="status in STATUS_ORDER" :key="status" :label="STATUS_LABEL[status]" :value="status" />
          </SegmentedControl>
          <Button label="Declare incident" size="sm" @click="declareIncident">
            <template #icon><span class="incident-add" aria-hidden="true" /></template>
          </Button>
        </HStack>
      </LayoutHeader>
    </template>
    <template #content>
      <LayoutContent role="main" :padding="0">
        <VStack :gap="0" class="incident-content">
          <HStack class="incident-search">
            <StackItem size="fill">
              <PowerSearch :config="config" :filters="filters" placeholder="Search incidents..."
                :result-count="visible.length" @change="value => {filters = [...value];}" />
            </StackItem>
          </HStack>
          <StackItem size="fill" class="incident-rows">
            <EmptyState v-if="groups.length === 0" title="No matching incidents" description="Adjust the status filter or clear search filters.">
              <template #icon><Icon :icon="settingsIcons.NotificationIcon" size="lg" /></template>
            </EmptyState>
            <VStack v-for="group in groups" :key="group.status" :gap="0">
              <HStack :gap="2" v-align="center" class="incident-group">
                <Text type="label" color="secondary">{{ STATUS_LABEL[group.status] }}</Text>
                <Text type="supporting" color="secondary">{{ group.items.length }}</Text>
              </HStack>
              <List density="compact" has-dividers>
                <ListItem v-for="item in group.items" :key="item.id" :label="item.title"
                  :description="[item.id, item.service, item.impact].join(' · ')"
                  :is-selected="(!narrow || isSheetOpen) && item.id === selectedId" @click="select(item.id)">
                  <template #start>
                    <StatusDot :variant="SEVERITY_DOT[item.severity]" :label="item.severity.toUpperCase()"
                      :is-pulsing="item.severity === 'sev1' && item.status === 'investigating'" />
                  </template>
                  <template #end>
                    <HStack :gap="3" v-align="center">
                      <Token v-if="!narrow" size="sm" :color="STATUS_TOKEN_COLOR[item.status]" :label="STATUS_LABEL[item.status]" />
                      <Timestamp :value="item.startedAt" format="date_time" color="secondary" />
                    </HStack>
                  </template>
                </ListItem>
              </List>
            </VStack>
          </StackItem>
        </VStack>
        <BottomSheet v-if="narrow && selected" :is-open="isSheetOpen" :label="selected.title" :padding="4" @open-change="isSheetOpen = $event">
          <IncidentInspector :incident="selected" @advance="advance" @escalate="escalate" />
        </BottomSheet>
      </LayoutContent>
    </template>
    <template v-if="!narrow" #end>
      <ResizeHandle direction="horizontal" has-divider :is-always-visible="false" :resizable="inspector.props" label="Resize inspector" />
      <LayoutPanel :resizable="inspector.props" :padding="0" role="complementary" label="Incident details">
        <IncidentInspector v-if="selected" :incident="selected" class="incident-inspector" @advance="advance" @escalate="escalate" />
        <EmptyState v-else title="No incident selected" description="Select an incident to see details and timeline." is-compact>
          <template #icon><Icon :icon="settingsIcons.NotificationIcon" size="lg" /></template>
        </EmptyState>
      </LayoutPanel>
    </template>
  </Layout>
</template>

<style scoped>
.incident-add { position: relative; display: inline-block; inline-size: 12px; block-size: 12px; }
.incident-add::before, .incident-add::after { content: ''; position: absolute; background: currentColor; inset: 5px 0; }
.incident-add::after { inset: 0 5px; }
.incident-content { height: 100%; min-height: 0; }
.incident-search { padding: var(--spacing-3); }
.incident-group { padding: var(--spacing-2) var(--spacing-3); background-color: var(--color-background-muted); }
.incident-rows { overflow-y: auto; min-height: 0; }
.incident-inspector { padding: var(--spacing-4); height: 100%; overflow-y: auto; }
</style>
