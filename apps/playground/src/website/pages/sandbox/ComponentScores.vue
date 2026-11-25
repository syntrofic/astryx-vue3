<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {computed, h, onBeforeUnmount, onMounted, ref, watch, type VNodeChild} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Drawer, DrawerHeader} from '@syntrofic/core/Drawer';
import {Grid} from '@syntrofic/core/Grid';
import {useClipboard} from '@syntrofic/core/hooks';
import {Icon} from '@syntrofic/core/Icon';
import {HStack, Layout, LayoutContent, VStack} from '@syntrofic/core/Layout';
import {Link} from '@syntrofic/core/Link';
import {MoreMenu} from '@syntrofic/core/MoreMenu';
import {Section} from '@syntrofic/core/Section';
import {Selector} from '@syntrofic/core/Selector';
import {Table, pixel, proportional, type TableColumn, type TablePlugin} from '@syntrofic/core/Table';
import {Heading, Text, type TextType} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {useToast} from '@syntrofic/core/Toast';
import {Toolbar} from '@syntrofic/core/Toolbar';
import {Stat} from '@syntrofic/lab';
import ComponentScoresDetails from './componentScoresDetails.vue';
import {AUDIT_PROMPT, buildRows, gradeVariants, ledgerFetchTimeout, ledgerUrl, packageOptions, rubricUrl,
  type Ledger, type ScoreRow,
} from './componentScoresData';

const ledger = ref<Ledger | null>(null);
const hasLocalLedger = ref(false);
const query = ref('');
const auditFilter = ref<string | null>(null);
const packageFilter = ref<string | null>(null);
const selectedRowId = ref<string | null>(null);
const panelOpen = ref(false);
const root = ref<HTMLElement | null>(null);
const drawer = ref<InstanceType<typeof Drawer> | null>(null);
const filterInput = ref<InstanceType<typeof TextInput> | null>(null);
const auditContent = ref<InstanceType<typeof LayoutContent> | null>(null);
const trigger = ref<HTMLElement | null>(null);
let restorePending = false;
const {copy} = useClipboard();
const toast = useToast();

const panelId = 'component-audit-details';
const auditOptions = [{value: 'audited', label: 'Audited'}, {value: 'tbd', label: 'TBD'}];
const token = {backgroundColor: 'var(--color-neutral)', borderRadius: 'var(--radius-inner)'};
const searchIcon = () => h(Icon, {icon: 'search', size: 'sm', color: 'secondary'});
const rows = computed(() => buildRows(ledger.value));
const selected = computed(() => rows.value.find(row => row.id === selectedRowId.value) ?? null);
const visible = computed(() => {
  const filter = query.value.trim().toLowerCase();
  return rows.value.filter(row =>
    (!filter || row.component.toLowerCase().includes(filter) || row.package.toLowerCase().includes(filter)) &&
    (auditFilter.value == null || row.audited === (auditFilter.value === 'audited')) &&
    (packageFilter.value == null || row.package === packageFilter.value),
  );
});
const stats = computed(() => {
  const audited = visible.value.filter(row => row.audited).length;
  const scores = visible.value.map(row => row.score).filter((score): score is number => typeof score === 'number');
  const total = visible.value.length;
  const average = scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null;
  return {audited, total, percent: total ? Math.round(audited / total * 1000) / 10 : 0, average, scored: scores.length};
});
const filtersActive = computed(() => auditFilter.value != null || packageFilter.value != null || query.value.length > 0);
function clearFilters() {
  auditFilter.value = null;
  packageFilter.value = null;
  query.value = '';
}

let controller: AbortController | undefined;
let timeout: ReturnType<typeof setTimeout> | undefined;
onMounted(async () => {
  controller = new AbortController();
  const signal = controller.signal;
  timeout = setTimeout(() => controller?.abort(), ledgerFetchTimeout);
  try {
    const local = `${import.meta.env.BASE_URL}website/component-scores.json`;
    for (const url of [local, ledgerUrl]) {
      if (signal.aborted) return;
      try {
        const response = await fetch(url, {cache: 'no-store', signal});
        if (!response.ok) continue;
        const data = await response.json() as Ledger;
        if (!signal.aborted && Array.isArray(data?.components)) {
          ledger.value = data;
          hasLocalLedger.value = url === local;
          return;
        }
      } catch {
        // The component roster remains available offline.
      }
    }
  } finally {
    clearTimeout(timeout);
  }
});
onBeforeUnmount(() => {
  controller?.abort();
  clearTimeout(timeout);
});

function findTrigger(row: ScoreRow) {
  return Array.from(root.value?.querySelectorAll<HTMLElement>('[data-component-audit-actions]') ?? [])
    .find(element => element.dataset.componentAuditActions === row.id);
}
function openAudit(row: ScoreRow, source?: HTMLElement | null) {
  if (!row.entry) return;
  trigger.value = source ?? null;
  restorePending = true;
  selectedRowId.value = row.id;
  panelOpen.value = true;
}
function restoreLatestTrigger() {
  if (panelOpen.value || !restorePending) return;
  restorePending = false;
  if (trigger.value?.isConnected) trigger.value.focus({preventScroll: true});
  else filterInput.value?.focus();
  trigger.value = null;
}
watch(() => drawer.value?.el, (dialog, _previous, cleanup) => {
  if (!dialog) return;
  const owner = dialog.ownerDocument.defaultView;
  let frame = 0;
  const restore = () => {
    if (panelOpen.value || !owner) return;
    owner.cancelAnimationFrame(frame);
    frame = owner.requestAnimationFrame(restoreLatestTrigger);
  };
  dialog.addEventListener('close', restore);
  dialog.addEventListener('toggle', restore);
  cleanup(() => {
    dialog.removeEventListener('close', restore);
    dialog.removeEventListener('toggle', restore);
    owner?.cancelAnimationFrame(frame);
  });
}, {flush: 'post'});
watch([panelOpen, selectedRowId], ([open, row], _previous, cleanup) => {
  const dialog = drawer.value?.el;
  const owner = dialog?.ownerDocument.defaultView;
  if (!open || !row || !dialog || !owner) return;
  const frame = owner.requestAnimationFrame(() => {
    const scroller = auditContent.value?.el ?? drawer.value?.contentEl;
    if (scroller) scroller.scrollTop = 0;
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus({preventScroll: true});
  });
  cleanup(() => owner.cancelAnimationFrame(frame));
}, {flush: 'post'});

async function copyPrompt(row: ScoreRow) {
  const didCopy = await copy(AUDIT_PROMPT.replaceAll('<Component>', row.component).replaceAll('<package>', row.package));
  toast(didCopy
    ? {body: `Audit prompt copied for ${row.component}.`, uniqueID: 'component-audit-prompt-copied'}
    : {body: `Could not copy the audit prompt for ${row.component}.`, type: 'error', uniqueID: 'component-audit-prompt-copy-error'});
}

const interactive = 'a, button, input, select, textarea, [role="button"], [role="link"], ' +
  '[role="checkbox"], [role="menu"], [role="menuitem"], [role="menuitemcheckbox"], ' +
  '[role="menuitemradio"], [role="listbox"], [role="option"], [contenteditable="true"]';
const rowActions: TablePlugin<ScoreRow> = {
  transformBodyRow(props, row) {
    if (!row.entry) return props;
    const previous = props.htmlProps.onClick as ((event: MouseEvent) => void) | undefined;
    return {...props, htmlProps: {...props.htmlProps,
      onClick(event: MouseEvent) {
        previous?.(event);
        const parent = event.currentTarget as Element | null;
        const target = event.target as Element | null;
        if (event.defaultPrevented || target?.closest?.(interactive) || parent?.ownerDocument.getSelection()?.toString()) return;
        const button = parent?.querySelector<HTMLElement>('[data-component-audit-actions]');
        button?.focus({preventScroll: true});
        openAudit(row, button);
      },
    }, xstyle: [...props.xstyle, {cursor: 'pointer'}]};
  },
};
const plugins = {auditDetails: rowActions};

function text(content: VNodeChild, type?: TextType, color?: 'secondary') {
  return h(Text, {type, color}, {default: () => content});
}
const columns: TableColumn<ScoreRow>[] = [
  {key: 'component', header: 'Component', width: proportional(3), renderCell: row => h(VStack, {gap: 1}, {
    default: () => [
      h(Text, {weight: 'medium'}, {default: () => row.component}),
      text(row.package, 'supporting', 'secondary'),
    ],
  })},
  {key: 'grade', header: 'Grade', width: pixel(88), renderCell: row =>
    h(Badge, {label: row.grade ?? 'TBD', variant: row.grade ? gradeVariants[row.grade as keyof typeof gradeVariants] ?? 'neutral' : undefined})},
  {key: 'score', header: 'Score', width: pixel(80), renderCell: row => text(row.score?.toFixed(1) ?? '—')},
  {key: 'weakest', header: 'Weakest rubric area', width: proportional(2),
    renderCell: row => text(row.weakest ?? '—', 'supporting', 'secondary')},
  {key: 'lastAudited', header: 'Last audited', width: pixel(136), renderCell: row => row.audited
    ? h(VStack, {gap: 1}, {default: () => [
      text(row.lastAudited, 'supporting'),
      text('rubric v' + (row.rubricVersion ?? ''), 'supporting', 'secondary'),
    ]})
    : text('never', 'supporting', 'secondary')},
  {key: 'actions', header: 'Actions', width: pixel(72), align: 'end', renderCell: row => h(MoreMenu, {
    label: `Actions for ${row.component} (${row.package})`, size: 'sm', 'data-component-audit-actions': row.id,
    items: [
      {label: 'Copy audit prompt', onClick: () => { void copyPrompt(row); }},
      ...(row.entry ? [{label: 'View audit', onClick: () => openAudit(row, findTrigger(row))}] : []),
    ],
  })},
];
</script>

<template>
  <div ref="root" class="component-scores">
    <VStack :gap="0" width="100%">
      <Section variant="transparent" :padding="4">
        <VStack :gap="5">
          <HStack :gap="4" justify="between" v-align="start" wrap="wrap">
            <VStack :gap="2" max-width="72ch">
              <Heading :level="1">Component Audits</Heading>
              <Text>
                To audit a component, open its <strong>Actions</strong> menu,
                choose <strong>Copy audit prompt</strong>, run the prompt against the component in the repository, then record the completed result in the local component ledger.
                This page automatically shows recorded scores and evidence; components without a recorded result remain <strong>TBD</strong>.
              </Text>
              <Link :href="rubricUrl" is-external-link>How components are graded, and how to get one audited</Link>
            </VStack>
            <Text type="supporting" color="secondary" role="status">
              {{ ledger?.updated ? 'Last updated ' + ledger.updated : 'Last updated unavailable' }}
            </Text>
          </HStack>

          <Toolbar label="Filter components" size="sm" :gap="2">
            <template #start>
              <HStack :gap="1" v-align="center">
                <Selector v-model:value="auditFilter" label="Audit status" is-label-hidden placeholder="Audit status" :options="auditOptions"
                  has-clear variant="ghost" size="sm" :control-xstyle="token" />
                <Selector v-model:value="packageFilter" label="Package" is-label-hidden placeholder="Package" :options="packageOptions"
                  has-clear variant="ghost" size="sm" :control-xstyle="token" />
                <Text type="supporting" color="secondary">{{ visible.length }} {{ visible.length === 1 ? 'result' : 'results' }}</Text>
                <template v-if="filtersActive">
                  <Text type="supporting" color="secondary" aria-hidden="true">·</Text>
                  <Button label="Clear all" variant="ghost" size="sm" @click="clearFilters" />
                </template>
              </HStack>
            </template>
            <template #end>
              <TextInput ref="filterInput" v-model:value="query" label="Search components" is-label-hidden placeholder="Search components…"
                :start-icon="searchIcon()" has-clear :width="240" size="sm" />
            </template>
          </Toolbar>

          <Grid :columns="{minWidth: 240, max: 2, repeat: 'fit'}" :gap="4">
            <Card :padding="4">
              <Stat size="sm" label="Audited" :value="`${stats.percent}%`"
                :description="`${stats.audited} of ${stats.total} components`" />
            </Card>
            <Card :padding="4">
              <Stat size="sm" label="Average score" :value="stats.average?.toFixed(1) ?? '—'"
                :description="stats.scored ? `Across ${stats.scored} scored components` : 'No scored components'" />
            </Card>
          </Grid>
        </VStack>
      </Section>

      <Section variant="transparent" :padding="4" :padding-block="0">
        <Table :data="visible" :columns="columns" :plugins="plugins" id-key="id" density="balanced" dividers="rows" has-hover />
      </Section>

      <VStack v-if="ledger?.caveats?.length" :padding="4">
        <Card>
          <VStack :gap="3">
            <Heading :level="2">Caveats on the recorded rows</Heading>
            <VStack :gap="2">
              <Text v-for="caveat in ledger.caveats" :key="caveat" type="supporting" color="secondary">{{ caveat }}</Text>
            </VStack>
          </VStack>
        </Card>
      </VStack>
    </VStack>

    <Drawer ref="drawer" :id="panelId" :is-open="panelOpen && selected?.entry != null" :has-scrim="false" :width="560"
      :label="selected ? selected.component + ' ' + selected.package + ' audit details' : 'Component audit details'"
      @open-change="panelOpen = $event">
      <Layout v-if="selected?.entry">
        <template #header>
          <DrawerHeader :subtitle="selected.package + ' component audit'" has-divider @open-change="panelOpen = $event">
            <template #title><span tabindex="-1" data-autofocus>{{ selected.component }}</span></template>
          </DrawerHeader>
        </template>
        <template #content>
          <LayoutContent ref="auditContent">
            <ComponentScoresDetails :entry="selected.entry" :current-rubric-version="ledger?.rubricVersion ?? null"
              :local="hasLocalLedger" />
          </LayoutContent>
        </template>
      </Layout>
    </Drawer>
  </div>
</template>

<style scoped>
.component-scores { width: 100%; min-width: 0; }
</style>
