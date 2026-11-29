<script setup lang="ts">
import {computed, h, onBeforeUnmount, ref, shallowRef, watch} from 'vue';
import {Avatar} from '@syntrofic/core/Avatar';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {StatusDot} from '@syntrofic/core/StatusDot';
import {Icon} from '@syntrofic/core/Icon';
import {ToggleButton} from '@syntrofic/core/ToggleButton';
import {Dialog, DialogHeader} from '@syntrofic/core/Dialog';
import {PowerSearch, createPowerSearchConfig, type PowerSearchFilter} from '@syntrofic/core/PowerSearch';
import {BottomSheet} from '@syntrofic/core/BottomSheet';
import {useMediaQuery} from '@syntrofic/core/composables';
import {ResizeHandle, useResizable} from '@syntrofic/core/Resizable';
import {Layout, LayoutContent, LayoutPanel} from '@syntrofic/core/Layout';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {AdjustmentsIcon, BookmarkAddIcon, BookmarkFilled, BookmarkIcon, CalendarIcon, EditIcon, ErrorIcon, UserAddIcon} from './jobIcons';
import JobDetail from './JobDetail.vue';
import JobFilterBar from './JobFilterBar.vue';
import JobViewMenu from './JobViewMenu.vue';
import JobViewSummary from './JobViewSummary.vue';
import {useToast} from '@syntrofic/core/Toast';
import {
  Table, pixel, proportional, useTableGroupedRows, useTableSelection,
  useTableSelectionState, useTableSortable, useTableSortableState, useTableStickyColumns,
  type TableColumn, type TablePlugin, type TableProps,
} from '@syntrofic/core/Table';
import {
  allJobs, fieldDefs, formatMoney, formatScheduled, groupKeyOf,
  COLUMN_LABELS, GROUP_ORDERS, INITIAL_FILTERS, INITIAL_SAVED_VIEWS, INITIAL_VIEW,
  PAGE_SIZE, PRIORITY_META, SORT_RANKS, STATUS_META,
  type SavedView, type ServiceJob, type ViewState,
} from './jobData';

const showToast = useToast();
const {config: searchConfig, applyFilters} = createPowerSearchConfig(fieldDefs, 'Jobs');
const filters = shallowRef<PowerSearchFilter[]>([...INITIAL_FILTERS]);
const view = shallowRef<ViewState>({...INITIAL_VIEW});
const saved = shallowRef<SavedView[]>([...INITIAL_SAVED_VIEWS]);
const activeSaved = ref('');
const savedBar = ref(false);
const viewSection = ref<'columns' | 'density' | 'sticky' | 'grouping'>('columns');
const editing = ref<'create' | 'rename' | null>(null);
const viewName = ref('');
const advanced = ref(false);
const query = ref('');
const shown = ref(PAGE_SIZE);
const selected = shallowRef(new Set<string>());
const collapsed = shallowRef(new Set<string>());
const job = shallowRef<ServiceJob | null>(null);
const compact = useMediaQuery('(max-width: 768px), (max-width: 1024px) and (pointer: coarse) and (hover: none)');
const detail = useResizable({defaultSize: 380, minSize: 320, maxSize: 560});
const rowKey = computed<TableProps['idKey']>(() => {
  const groupKey = groups.value?.idKey;
  return groupKey ? item => groupKey(item as ServiceJob) : 'id';
});
const matches = computed(() => {
  const rows = applyFilters(filters.value, allJobs);
  const term = query.value.trim().toLowerCase();
  if (!term) return rows;
  return rows.filter(item => [item.summary, item.customer, item.id].some(value => value.toLowerCase().includes(term)));
});
const sortable = useTableSortableState<ServiceJob>({
  get data() {return matches.value;},
  defaultSort: [{sortKey: 'priority', direction: 'ascending'}],
  comparators: {
    priority: (a, b) => SORT_RANKS.priority[a.priority] - SORT_RANKS.priority[b.priority],
    status: (a, b) => SORT_RANKS.status[a.status] - SORT_RANKS.status[b.status],
  },
  onSortChange: () => {shown.value = PAGE_SIZE;},
});
const ordered = computed(() => {
  const rows = [...sortable.sortedData];
  const field = view.value.grouping;
  if (field === 'none') return rows;
  const order = GROUP_ORDERS[field];
  return rows.sort((a, b) => order.indexOf(groupKeyOf(a, field)) - order.indexOf(groupKeyOf(b, field)));
});
const visibleCount = computed(() => {
  const field = view.value.grouping;
  let end = Math.min(shown.value, ordered.value.length);
  if (field === 'none' || end === 0 || end === ordered.value.length) return end;
  const key = groupKeyOf(ordered.value[end - 1], field);
  while (end < ordered.value.length && groupKeyOf(ordered.value[end], field) === key) end++;
  return end;
});
const visible = computed(() => ordered.value.slice(0, visibleCount.value));
const hasMore = computed(() => visibleCount.value < ordered.value.length);
const loading = ref(false);
const sentinel = shallowRef<HTMLElement | null>(null);
let loadTimer: ReturnType<typeof setTimeout> | undefined;
function cancelLoad() {
  clearTimeout(loadTimer);
  loadTimer = undefined;
  loading.value = false;
}
function loadMore() {
  if (loading.value || !hasMore.value) return;
  loading.value = true;
  loadTimer = setTimeout(() => {
    shown.value = visibleCount.value + PAGE_SIZE;
    cancelLoad();
  }, 500);
}
watch(ordered, () => {
  cancelLoad();
  shown.value = PAGE_SIZE;
});
watch([sentinel, hasMore], ([node, more], _previous, onCleanup) => {
  if (!node || !more || typeof IntersectionObserver === 'undefined') return;
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) loadMore();
  }, {rootMargin: '240px'});
  observer.observe(node);
  onCleanup(() => observer.disconnect());
}, {flush: 'post'});
onBeforeUnmount(cancelLoad);
watch([filters, query], () => {
  shown.value = PAGE_SIZE;
  selected.value = new Set();
  if (job.value && !matches.value.some(item => item.id === job.value?.id)) job.value = null;
});

const groups = computed(() => {
  const field = view.value.grouping;
  if (field === 'none') return undefined;
  return useTableGroupedRows({
    data: visible.value,
    groupBy: item => groupKeyOf(item, field),
    groupOrder: GROUP_ORDERS[field],
    collapsedGroups: collapsed.value,
    getRowKey: item => item.id,
    onToggleGroup: key => {
      const next = new Set(collapsed.value);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      collapsed.value = next;
    },
  });
});
const sort = useTableSortable<ServiceJob>({
  get sort() {return sortable.sort;},
  allowUnsortedState: true,
  isMultiSortEnabled: true,
  onSortChange: next => sortable.sortConfig.onSortChange(next),
});
const rowActivation: TablePlugin<ServiceJob> = {
  transformBodyRow(props, item) {
    if (!item.id) return props;
    const active = item.id === job.value?.id;
    return {...props, htmlProps: {...props.htmlProps,
      tabindex: 0,
      'aria-current': active || undefined,
      onClick: (event: MouseEvent) => {
        if (!(event.target as Element | null)?.closest('input, button, a, select, textarea')) job.value = item;
      },
      onKeydown: (event: KeyboardEvent) => {
        if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return;
        event.preventDefault();
        job.value = item;
      },
    }};
  },
  transformBodyCell(props, _column, item) {
    if (!item.id || item.id !== job.value?.id) return props;
    return {...props, xstyle: [...props.xstyle, {backgroundColor: 'var(--color-accent-muted)'}]};
  },
};
const selection = computed(() => useTableSelectionState<ServiceJob>({
  data: visible.value,
  idKey: 'id',
  getIsItemSelectable: item => typeof item.id === 'string',
  selectedKeys: selected.value,
  setSelectedKeys: keys => {selected.value = new Set(typeof keys === 'function' ? keys(selected.value) : keys);},
}));
const stickyCount = {none: 0, one: 1, two: 2} as const;
const plugins = computed(() => {
  const startCount = stickyCount[view.value.stickyStart];
  const endCount = stickyCount[view.value.stickyEnd];
  const keys = view.value.columnKeys;
  return {
    sort,
    selection: useTableSelection({
      ...selection.value.selectionConfig,
      getRowLabel: item => `${item.id} ${item.summary}`,
      hasRowHighlight: false,
    }),
    sticky: useTableStickyColumns<ServiceJob>({
      startKeys: compact.value ? [] : keys.slice(0, startCount),
      endKeys: !compact.value && endCount ? keys.slice(-endCount) : [],
    }),
    ...(groups.value ? {grouping: groups.value.plugin} : {}),
    rowActivation,
  } as unknown as Record<string, TablePlugin>;
});
const rowData = computed(() => groups.value?.data ?? visible.value);
const renderedColumns = computed(() => view.value.columnKeys.map(key => {
  const column: TableColumn<ServiceJob> = {
    key,
    header: COLUMN_LABELS[key],
    sortable: true,
    width: key === 'summary' ? proportional(2) : pixel(key === 'address' ? 200 : 140),
    renderCell: item => {
      if (!item.id) return null;
      const isDensityCompact = view.value.density === 'compact';
      const cellLines = isDensityCompact ? 1 : 0;
      const bodyText = (value: unknown) => h(Text, {
        type: 'body',
        ...(cellLines ? {maxLines: cellLines} : {}),
      }, () => String(value));
      if (key === 'summary') {
        if (isDensityCompact) return h(Text, {type: 'body', maxLines: 1}, () => item.summary);
        return h(HStack, {gap: 3, vAlign: 'center'}, () => h(VStack, {gap: 0}, () => [
          h(Text, {type: 'body'}, () => item.summary),
          h(Text, {type: 'supporting', color: 'secondary'}, () => item.id),
        ]));
      }
      if (key === 'customer') return bodyText(item.customer);
      if (key === 'technician') {
        return h(HStack, {gap: 2, vAlign: 'center'}, () => [
          h(Avatar, {name: item.technician, size: 'sm'}),
          bodyText(item.technician),
        ]);
      }
      if (key === 'status') {
        const {label, badge} = STATUS_META[item.status];
        return h(Badge, {variant: badge, label});
      }
      if (key === 'priority') {
        const {label, dot} = PRIORITY_META[item.priority];
        return h(HStack, {gap: 2, vAlign: 'center'}, () => [
          h(StatusDot, {variant: dot, label, isPulsing: item.priority === 'urgent'}),
          bodyText(label),
        ]);
      }
      if (key === 'quoted') return bodyText(formatMoney(item.quoted));
      if (key === 'scheduledAt') return bodyText(formatScheduled(item.scheduledAt));
      return bodyText(item[key]);
    },
  };
  return column;
}) as unknown as TableColumn[]);

function replaceFilters(next: ReadonlyArray<PowerSearchFilter>) {
  filters.value = [...next];
  activeSaved.value = '';
}
function clearFilters() {
  query.value = '';
  replaceFilters([]);
}
function setView(next: ViewState) {
  if (next.grouping !== view.value.grouping) collapsed.value = new Set();
  view.value = next;
  activeSaved.value = '';
}
function openView(item?: SavedView) {
  filters.value = item ? [...item.filters] : [];
  advanced.value = false;
  activeSaved.value = item?.id ?? '';
  if (item) {
    view.value = {...item.view, columnKeys: [...item.view.columnKeys]};
    collapsed.value = new Set();
  }
}
function toggleSavedBar(open: boolean) {
  savedBar.value = open;
  if (open) advanced.value = false;
}
function startViewForm(mode: 'create' | 'rename') {
  viewName.value = mode === 'rename' ? saved.value.find(item => item.id === activeSaved.value)?.name ?? '' : '';
  editing.value = mode;
}
function saveView() {
  const name = viewName.value.trim();
  if (!name) return;
  if (editing.value === 'rename') {
    saved.value = saved.value.map(item => item.id === activeSaved.value ? {...item, name} : item);
  } else if (editing.value === 'create') {
    const id = `saved-${Date.now()}`;
    saved.value = [...saved.value, {id, name, filters: [...filters.value],
      view: {...view.value, columnKeys: [...view.value.columnKeys]}}];
    activeSaved.value = id;
  }
  editing.value = null;
}
function deleteView() {
  saved.value = saved.value.filter(item => item.id !== activeSaved.value);
  activeSaved.value = '';
  editing.value = null;
}
const bulkActions = [
  {key: 'assign', label: 'Assign', icon: UserAddIcon, body: (ids: string) => `Demo: a technician would be assigned to ${ids} here`},
  {key: 'reschedule', label: 'Reschedule', icon: CalendarIcon, body: (ids: string) => `Demo: ${ids} would be rescheduled here`},
  {key: 'cancel', label: 'Cancel', icon: ErrorIcon, body: (ids: string) => `Demo: ${ids} would be canceled here`},
] as const;
const formTitle = computed(() => editing.value === 'rename' ? 'Edit saved view' : 'Create new saved view');
const formSubtitle = computed(() => editing.value === 'rename'
  ? 'Renaming only. The configuration is what was captured when the view was saved.'
  : 'Captures the filters and the table configuration as they are now.');
const capturedView = computed(() => editing.value === 'rename' ? saved.value.find(item => item.id === activeSaved.value) : undefined);

</script>

<template>
  <Layout class="job-template">
    <template #header>
      <VStack :gap="3" class="job-toolbar">
        <HStack :gap="3" v-align="center">
          <Heading :level="1" class="job-heading">Service jobs</Heading>
          <Button label="New job" variant="primary" @click="showToast({body: 'Demo: a new job form would open here', uniqueID: 'new-job'})" />
        </HStack>
        <div v-if="selected.size" class="job-bulk-bar">
          <div class="job-bulk-actions">
            <Button v-for="action in bulkActions" :key="action.key" :label="action.label" size="sm" variant="ghost"
              @click="showToast({body: action.body([...selected].join(', ')), uniqueID: `bulk-${action.key}`})">
              <template #icon><Icon :icon="action.icon" size="sm" /></template>
            </Button>
          </div>
          <div class="job-bulk-readout">
            <Text>{{ selected.size }} {{ selected.size === 1 ? 'job' : 'jobs' }} selected</Text>
            <Text type="supporting" color="secondary">•</Text>
            <Button label="Unselect All" size="sm" variant="ghost" @click="selected = new Set()" />
          </div>
        </div>
        <div v-else class="job-toolbar-row">
          <div class="job-toolbar-primary">
            <PowerSearch v-if="advanced" :config="searchConfig" :filters="filters" label="Search jobs"
              placeholder='Try "quote > 1000" or "status is Overdue"' :result-count="matches.length" @change="replaceFilters" />
            <div v-else-if="savedBar" class="job-saved-row">
              <Text type="label">Saved views:</Text>
              <div class="job-saved-scroll">
                <ToggleButton label="All" size="sm" class="job-saved-chip" :is-pressed="!activeSaved" @pressed-change="openView()" />
                <ToggleButton v-for="item in saved" :key="item.id" :label="item.name" size="sm" class="job-saved-chip"
                  :is-pressed="activeSaved === item.id" @pressed-change="pressed => openView(pressed ? item : undefined)">
                  <template #icon><Icon :icon="BookmarkIcon" size="sm" /></template>
                </ToggleButton>
                <Button v-if="activeSaved" label="Edit saved view" tooltip="Edit saved view" is-icon-only size="sm" variant="ghost"
                  @click="startViewForm('rename')"><template #icon><Icon :icon="EditIcon" size="sm" /></template></Button>
              </div>
            </div>
            <JobFilterBar v-else :filters="filters" :query="query" :result-count="matches.length" :compact="compact"
              @update:query="value => { query = value; activeSaved = ''; }" @change="replaceFilters" @clear="clearFilters"
              @power-search="advanced = true" />
          </div>
          <div class="job-toolbar-end">
            <template v-if="!savedBar">
              <ToggleButton v-if="advanced" label="Power search" tooltip="Power search" is-icon-only size="sm" is-pressed
                :icon="AdjustmentsIcon" @pressed-change="advanced = false" />
              <JobViewMenu v-model:section="viewSection" :view="view" :compact="compact" @change="setView" />
              <Button label="Create saved view" tooltip="Create saved view" is-icon-only size="sm" variant="ghost"
                @click="startViewForm('create')"><template #icon><Icon :icon="BookmarkAddIcon" size="sm" /></template></Button>
            </template>
            <ToggleButton label="Saved views" tooltip="Saved views" is-icon-only size="sm" :is-pressed="savedBar"
              @pressed-change="toggleSavedBar">
              <template #icon><Icon :icon="savedBar ? BookmarkFilled : BookmarkIcon" size="sm" /></template>
            </ToggleButton>
          </div>
        </div>
      </VStack>
    </template>
    <template #content>
      <LayoutContent is-scrollable>
        <Table :columns="renderedColumns" :data="rowData" :id-key="rowKey"
          :plugins="plugins" :density="view.density" has-hover />
        <div v-if="hasMore" ref="sentinel" class="job-sentinel">
          <Button :label="loading ? 'Loading jobs…' : 'Load more'" variant="ghost" :is-loading="loading" @click="loadMore" />
        </div>
      </LayoutContent>
    </template>
    <template v-if="job && !compact" #end>
      <ResizeHandle direction="horizontal" is-reversed has-divider pill-placement="end"
        :resizable="detail.props" label="Resize job details" />
      <LayoutPanel :resizable="detail.props" :padding="0" role="complementary" label="Job details">
        <JobDetail :item="job" @close="job = null" />
      </LayoutPanel>
    </template>
  </Layout>
  <BottomSheet label="Job details" :is-open="compact && job !== null" @open-change="open => {if (!open) job = null;}">
    <JobDetail v-if="job" :item="job" @close="job = null" />
  </BottomSheet>
  <component :is="compact ? BottomSheet : Dialog" :is-open="editing !== null" :label="formTitle" purpose="form"
    v-bind="compact ? {height: 'tall'} : {}" @open-change="open => {if (!open) editing = null;}">
    <DialogHeader v-if="!compact" :title="formTitle" :subtitle="formSubtitle" @open-change="open => {if (!open) editing = null;}" />
    <form class="job-view-form" @submit.prevent="saveView">
      <HStack v-if="compact" :gap="2" v-align="center">
        <Heading :level="2" class="job-heading">{{ formTitle }}</Heading>
        <Button label="Close" size="sm" variant="ghost" @click="editing = null" />
      </HStack>
      <Text v-if="compact" type="supporting" color="secondary">{{ formSubtitle }}</Text>
      <TextInput v-model:value="viewName" label="Name" is-required :has-auto-focus="editing === 'create'" />
      <div>
        <Text type="label">This view saves</Text>
        <JobViewSummary :view="capturedView?.view ?? view" :filters="capturedView?.filters ?? filters" />
      </div>
      <HStack :gap="2" class="job-view-actions">
        <Button v-if="editing === 'rename'" label="Delete" variant="destructive" @click="deleteView" />
        <Button :label="editing === 'rename' ? 'Save' : 'Create'" type="submit" variant="primary" :is-disabled="!viewName.trim()" />
      </HStack>
    </form>
  </component>
</template>

<style scoped>
.job-toolbar { padding: var(--spacing-4); container: toolbar / inline-size; }
.job-toolbar-row, .job-toolbar-end, .job-saved-row, .job-saved-scroll, .job-bulk-bar, .job-bulk-actions, .job-bulk-readout {
  display: flex; align-items: center;
}
.job-toolbar-row, .job-bulk-bar { flex-wrap: wrap; gap: var(--spacing-3); }
.job-toolbar-primary { flex: 1 1 0; min-inline-size: 0; container: filter-row / inline-size; }
.job-toolbar-end { flex: 0 0 auto; gap: var(--spacing-3); margin-inline-start: auto; }
.job-saved-row, .job-saved-scroll { gap: var(--spacing-2); min-inline-size: 0; white-space: nowrap; }
.job-saved-scroll { overflow-x: auto; overscroll-behavior-inline: contain; }
.job-saved-chip { flex: 0 0 auto; border: var(--border-width) solid var(--color-border-emphasized); }
.job-bulk-bar { padding: var(--spacing-2) var(--spacing-3); background: var(--color-background-muted); border-radius: var(--radius-container); }
.job-bulk-actions { flex: 1 1 auto; gap: var(--spacing-1); }
.job-bulk-readout { gap: var(--spacing-3); }
@container toolbar (max-width: 860px) { .job-toolbar-primary { flex-basis: 100%; } }
.job-heading { flex: 1; }
.job-view-form { display: grid; gap: var(--spacing-3); padding: var(--spacing-3); }
.job-sentinel { padding: var(--spacing-3); text-align: center; }
.job-view-actions { justify-content: space-between; }
:deep(.job-priority) { display: inline-flex; align-items: center; gap: 8px; }
:deep(.job-priority)::before { content: ''; inline-size: 8px; block-size: 8px; border-radius: 50%; background: var(--color-text-secondary); }
:deep(.job-priority[data-tone='warning'])::before { background: var(--color-warning); }
:deep(.job-priority[data-tone='error'])::before { background: var(--color-error); }
</style>
