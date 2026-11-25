<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Sandbox v0.7.17 Template Audits (MIT).
import {computed, h, onMounted, onUnmounted, ref, shallowRef, watch} from 'vue';
import {Badge, Button, Card, Drawer, DrawerHeader, Grid, Heading, HStack, Icon, Layout, LayoutContent,
  Link, Section, Selector, Table, Text, TextInput, Toolbar, VStack, proportional, useTableSortable,
  useTableSortableState, type TableColumn, type TablePlugin, type TableSortState} from '@syntrofic/core';
import {Stat} from '@syntrofic/lab';
import AuditDetails from './sandboxTemplateAuditDetails.vue';
import AuditActions from './sandboxTemplateAuditActions.vue';
import {buildAuditRows, gradeVariant, type AuditRow} from './sandboxTemplateAuditRows';
import {isTemplateAuditLedger, TEMPLATE_LEDGER_FETCH_TIMEOUT_MS, TEMPLATE_LEDGER_URL, TEMPLATE_RUBRIC_URL,
  templateLedgerSeed, type TemplateAuditLedger} from './sandboxTemplateAuditLedger';

const ledger = shallowRef<TemplateAuditLedger>(templateLedgerSeed);
const hasLocalLedger = ref(false);
const query = ref('');
const auditFilter = ref<string | null>(null);
const typeFilter = ref<string | null>('page');
const sort = shallowRef<TableSortState>([]);
const selectedRowId = ref<string | null>(null);
const open = ref(false);
const drawer = ref<{el: HTMLDialogElement | null} | null>(null);
const filterInput = ref<{focus: () => void} | null>(null);
const scroll = ref<{el: HTMLElement | null} | null>(null);
const heading = ref<HTMLElement | null>(null);
let trigger: HTMLElement | null = null;
let request: AbortController | undefined;
const statusOptions = [{value: 'audited', label: 'Audited'}, {value: 'tbd', label: 'TBD'}];
const typeOptions = [{value: 'page', label: 'Page'}, {value: 'block', label: 'Block'}];
const filterStyle = {backgroundColor: 'var(--color-neutral)', borderRadius: 'var(--radius-inner)'};
const pixel = (value: number) => ({type: 'pixel' as const, value});

onMounted(async () => {
  const controller = new AbortController();
  request = controller;
  const timeout = setTimeout(() => controller.abort(), TEMPLATE_LEDGER_FETCH_TIMEOUT_MS);
  try {
    const local = `${import.meta.env.BASE_URL}website/template-scores.json`;
    for (const url of [local, TEMPLATE_LEDGER_URL]) {
      if (controller.signal.aborted) return;
      try {
        const response = await fetch(url, {cache: 'no-store', signal: controller.signal});
        if (!response.ok) continue;
        const data: unknown = await response.json();
        if (!controller.signal.aborted && isTemplateAuditLedger(data)) {
          ledger.value = data;
          hasLocalLedger.value = url === local;
          return;
        }
      } catch {
        // The bundled historical seed remains available offline.
      }
    }
  } finally {
    clearTimeout(timeout);
  }
});
onUnmounted(() => request?.abort());

const rows = computed(() => buildAuditRows(ledger.value, hasLocalLedger.value));
const selected = computed(() => rows.value.find(row => row.id === selectedRowId.value));
const visible = computed(() => {
  const needle = query.value.trim().toLowerCase();
  return rows.value.filter(row =>
    [row.name, row.description, row.component, row.type].some(value => value.toLowerCase().includes(needle)) &&
    (auditFilter.value == null || row.audited === (auditFilter.value === 'audited')) &&
    (typeFilter.value == null || row.type.toLowerCase() === typeFilter.value));
});
const stats = computed(() => {
  const audited = visible.value.flatMap(row => typeof row.score === 'number' ? [row.score] : []);
  return {
    count: audited.length, total: visible.value.length,
    percentage: visible.value.length ? Math.round(audited.length / visible.value.length * 1000) / 10 : 0,
    average: audited.length ? (audited.reduce((total, score) => total + score, 0) / audited.length).toFixed(1) : '—',
  };
});
const sortState = useTableSortableState({
  get data() { return visible.value; },
  get sort() { return sort.value; },
});
const sorted = computed(() => sortState.sortedData);

function clearFilters() {
  query.value = '';
  auditFilter.value = null;
  typeFilter.value = null;
}
function showAudit(row: AuditRow, element: HTMLElement | null) {
  if (!row.audit) return;
  if (element) trigger = element;
  selectedRowId.value = row.id;
  open.value = true;
}
watch([open, selectedRowId], ([isOpen], _, onCleanup) => {
  if (!isOpen) return;
  const frame = requestAnimationFrame(() => {
    if (scroll.value?.el) scroll.value.el.scrollTop = 0;
    heading.value?.focus({preventScroll: true});
  });
  onCleanup(() => cancelAnimationFrame(frame));
}, {flush: 'post'});
watch(() => drawer.value?.el, (dialog, _, onCleanup) => {
  if (!dialog) return;
  function restoreFocus() {
    if (trigger?.isConnected) trigger.focus();
    else filterInput.value?.focus();
  }
  dialog.addEventListener('close', restoreFocus);
  onCleanup(() => dialog.removeEventListener('close', restoreFocus));
}, {flush: 'post'});

const columns: TableColumn<AuditRow>[] = [
  {key: 'name', header: 'Template', width: proportional(3), sortable: true,
    renderCell: row => h(VStack, {gap: 1}, {default: () => [
      h(Link, {href: row.href, target: '_blank', rel: 'noopener noreferrer'}, {default: () => row.name}),
      h(Text, {type: 'supporting', color: 'secondary'}, {default: () => row.type}),
    ]})},
  {key: 'grade', header: 'Grade', width: pixel(88), sortable: true,
    renderCell: row => h(Badge, {label: row.grade, variant: row.audit ? gradeVariant[row.audit.grade] : 'neutral'})},
  {key: 'score', header: 'Score', width: pixel(80), sortable: true,
    renderCell: row => h(Text, {hasTabularNumbers: true}, {default: () => row.score ?? '—'})},
  {key: 'weakest', header: 'Weakest rubric area', width: proportional(2), sortable: true,
    renderCell: row => h(Text, {type: 'supporting', color: 'secondary'}, {default: () => row.weakest ?? '—'})},
  {key: 'lastAudited', header: 'Last audited', width: pixel(120), sortable: true,
    renderCell: row => h(Text, {type: 'supporting', color: row.audit ? undefined : 'secondary'}, {default: () => row.lastAudited ?? 'never'})},
  {key: 'actions', header: 'Actions', align: 'end', width: pixel(88),
    renderCell: row => h(AuditActions, {row, onView: showAudit})},
];
const interactive = 'a, button, input, select, textarea, [role="button"], [role="link"], [role="checkbox"], [role="menu"], [role="menuitem"], [contenteditable="true"]';
const auditDetails: TablePlugin<AuditRow> = {
  transformBodyRow(props, row) {
    if (!row.audit) return props;
    return {
      ...props, xstyle: [...props.xstyle, {cursor: 'pointer'}],
      htmlProps: {...props.htmlProps, onClick(event: MouseEvent) {
        if (typeof props.htmlProps.onClick === 'function') props.htmlProps.onClick(event);
        if (event.defaultPrevented || (event.target instanceof Element && event.target.closest(interactive)) || window.getSelection()?.toString()) return;
        const anchor = (event.currentTarget as HTMLElement | null)?.querySelector<HTMLElement>('[data-testid="template-audit-row-actions"]');
        anchor?.focus();
        showAudit(row, anchor ?? null);
      }},
    };
  },
};
const sortable = useTableSortable<AuditRow>({
  get sort() { return sort.value; },
  onSortChange(next) { sort.value = next; },
});
</script>

<template>
  <VStack :gap="0" width="100%">
    <Section variant="transparent" :padding="4">
      <VStack :gap="5">
        <HStack :gap="4" h-align="between" v-align="start" wrap="wrap">
          <VStack :gap="2" max-width="76ch">
            <Heading :level="1">Template Audits</Heading>
            <Text>Choose Actions → Copy audit prompt, then run it against the template in the repository. Record the completed audit in the local template ledger. The score, date, and details appear here when the ledger is loaded. Templates awaiting an audit show TBD.</Text>
            <Link :href="TEMPLATE_RUBRIC_URL" is-external-link>How official templates are graded</Link>
          </VStack>
          <Text type="supporting" color="secondary">Last updated {{ ledger.updated }}</Text>
        </HStack>

        <Toolbar label="Template table filters" size="sm" :gap="2" style="width: 100%">
          <template #start>
            <Selector label="Audit status" is-label-hidden placeholder="Audit status" variant="ghost" has-clear
              :value="auditFilter" :options="statusOptions" :control-xstyle="filterStyle"
              @change="value => auditFilter = value === 'audited' || value === 'tbd' ? value : null" />
            <Selector label="Template type" is-label-hidden placeholder="Type" variant="ghost" has-clear
              :value="typeFilter" :options="typeOptions" :control-xstyle="filterStyle"
              @change="value => typeFilter = value === 'page' || value === 'block' ? value : null" />
            <Text type="supporting" color="secondary" aria-live="polite">{{ visible.length }} {{ visible.length === 1 ? 'result' : 'results' }}</Text>
            <template v-if="auditFilter != null || typeFilter != null || query !== ''">
              <Text type="supporting" color="secondary">·</Text>
              <Button variant="ghost" label="Clear all" :on-click="clearFilters" />
            </template>
          </template>
          <template #end>
            <TextInput ref="filterInput" label="Search templates" is-label-hidden placeholder="Search templates…" :value="query"
              :on-change="value => query = value" has-clear :width="240">
              <template #start-icon><Icon icon="search" size="sm" /></template>
            </TextInput>
          </template>
        </Toolbar>

        <Grid :columns="{minWidth: 240, max: 2, repeat: 'fit'}" :gap="4">
          <Card :padding="4">
            <Stat size="sm" label="Audited" :value="`${stats.percentage}%`"
              :description="`${stats.count} of ${stats.total} templates`" />
          </Card>
          <Card :padding="4">
            <Stat size="sm" label="Average score" :value="stats.average"
              :description="stats.count ? 'Across audited templates' : 'No audited templates'" />
          </Card>
        </Grid>
      </VStack>
    </Section>

    <Section variant="transparent" :padding="4" :padding-block="0">
      <Table :data="sorted" :columns="columns" id-key="id" density="balanced" dividers="rows" has-hover
        :plugins="{auditDetails, sortable}" />
    </Section>

    <Section v-if="ledger.caveats?.length" variant="transparent" :padding="4">
      <Card><VStack :gap="3">
        <Heading :level="2">Caveats on the recorded rows</Heading>
        <Text v-for="caveat in ledger.caveats" :key="caveat" type="supporting" color="secondary">{{ caveat }}</Text>
      </VStack></Card>
    </Section>
  </VStack>

  <Drawer id="template-audit-details" ref="drawer" :is-open="open && selected?.audit != null"
    :label="selected ? selected.name + ' template audit details' : 'Template audit details'"
    :has-scrim="false" :width="560" @open-change="value => open = value">
    <Layout v-if="selected">
      <template #header>
        <DrawerHeader :title="selected.name" has-divider :on-open-change="value => open = value">
          <template #title><span ref="heading" tabindex="-1" data-autofocus>{{ selected.name }}</span></template>
        </DrawerHeader>
      </template>
      <template #content><LayoutContent ref="scroll"><AuditDetails :row="selected" /></LayoutContent></template>
    </Layout>
  </Drawer>
</template>
