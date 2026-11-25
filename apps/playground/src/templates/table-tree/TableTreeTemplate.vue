<script setup lang="ts">
import {computed, h, nextTick, ref, shallowRef, watch} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {BreadcrumbItem, Breadcrumbs} from '@syntrofic/core/Breadcrumbs';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Divider} from '@syntrofic/core/Divider';
import {DropdownMenu} from '@syntrofic/core/DropdownMenu';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {Icon} from '@syntrofic/core/Icon';
import {IconButton} from '@syntrofic/core/IconButton';
import {Layout, LayoutContent, LayoutPanel} from '@syntrofic/core/Layout';
import {resolveAnchor} from '@syntrofic/core/Layer';
import {Link} from '@syntrofic/core/Link';
import {Markdown} from '@syntrofic/core/Markdown';
import {Section} from '@syntrofic/core/Section';
import {SizeProvider} from '@syntrofic/core/SizeContext';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {Tab, TabList} from '@syntrofic/core/TabList';
import {
  Table, pixel, proportional, useTableColumnResize, useTableSortable, useTableSortableState,
  useTableTreeData, useTableTreeState, type TableColumn, type TablePlugin, type TableSortState,
} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {Toolbar} from '@syntrofic/core/Toolbar';
import {useToast} from '@syntrofic/core/Toast';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import {useMediaQuery} from '@syntrofic/core/composables';
import {settingsIcons} from '../shared/settingsIcons';
import RepositoryAbout from './RepositoryAbout.vue';
import {
  collectIds, commitAge, countMatches, DEFAULT_EXPANDED, pruneTree, readmeFor,
  ROLLED_UP, ROOT_NAME, withRollups, type RepoEntry,
} from './repositoryData';

const toast = useToast();
const query = ref('');
const manualExpandedIds = shallowRef<ReadonlySet<string>>(new Set(DEFAULT_EXPANDED));
const selectedId = ref<string | null>(null);
const focusedId = ref<string | null>(null);
const columnWidths = shallowRef<Record<string, number>>({});
const sortState = shallowRef<TableSortState>([]);
const searchOpen = ref(false);
const headerEl = shallowRef<HTMLElement | null>(null);
const bodyEl = shallowRef<HTMLElement | null>(null);
function setHeader(element: unknown): void { headerEl.value = resolveAnchor(element); }
function setBody(element: unknown): void { bodyEl.value = resolveAnchor(element); }
const searchInput = shallowRef<{focus?: () => void} | null>(null);
const tab = ref('readme');

function measuredWidth(element: typeof headerEl) {
  const width = ref<number | null>(null);
  watch(element, (node, _previous, onCleanup) => {
    if (!node) return;
    const update = () => { width.value = node.getBoundingClientRect().width; };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(node);
    onCleanup(() => observer.disconnect());
  }, {flush: 'post'});
  return width;
}
const headerWidth = measuredWidth(headerEl);
const bodyWidth = measuredWidth(bodyEl);
const narrowHeader = computed(() => headerWidth.value != null && headerWidth.value <= 720);
const narrowBody = computed(() => bodyWidth.value != null && bodyWidth.value <= 720);
const sidebarInline = useMediaQuery('(min-width: 1024px)');
const needle = computed(() => query.value.trim().toLowerCase());
const searching = computed(() => needle.value.length > 0);
const matchCount = computed(() => searching.value ? countMatches(ROLLED_UP, needle.value) : 0);
const data = computed(() => searching.value ? withRollups(pruneTree(ROLLED_UP, needle.value)) : ROLLED_UP);
const expandedIds = computed(() => searching.value ? collectIds(data.value, new Set()) : manualExpandedIds.value);
const readme = computed(() => readmeFor(selectedId.value));
const activeTab = computed(() => selectedId.value == null ? tab.value : 'readme');
const tabPlaceholder: Record<string, string> = {
  conduct: 'The Contributor Covenant, version 2.1, applies to this project.',
  license: 'MIT. Do what you like, keep the notice, expect no warranty.',
  security: 'Report vulnerabilities privately through a security advisory.',
};

function demo(body: string, uniqueID: string): void { toast({body, uniqueID}); }
const socials = [
  {label: 'stars', action: 'Star', count: '12.6k', icon: settingsIcons.SparklesIcon, message: 'Demo: the repository would be starred here'},
  {label: 'watching', action: 'Watch', count: '97', icon: settingsIcons.EyeIcon, message: 'Demo: you would watch the repository here'},
  {label: 'forks', action: 'Fork', count: '1.3k', icon: settingsIcons.ShareIcon, message: 'Demo: a fork would be created here'},
];
const refs = [
  {label: '171 Branches', icon: settingsIcons.ShareIcon},
  {label: '56 Tags', icon: settingsIcons.TagIcon},
];
const branchItems = [
  ...['main', 'next'].map(label => ({label, onClick: () => demo(`Demo: switching to ${label} would happen here`, label)})),
  {type: 'divider' as const},
  {label: 'View all branches', onClick: () => demo('Demo: the branch list would open here', 'view-all-branches')},
];
const addItems = [
  {label: 'Create new file', onClick: () => demo('Demo: a new file would open here', 'create-new-file')},
  {label: 'Upload files', onClick: () => demo('Demo: the file upload would open here', 'upload-files')},
];

function setExpanded(id: string, open: boolean): void {
  if (searching.value) return;
  const next = new Set(manualExpandedIds.value);
  if (open) next.add(id);
  else next.delete(id);
  manualExpandedIds.value = next;
}
function selectFolder(id: string): void {
  selectedId.value = id;
  setExpanded(id, true);
}

const crumbs = computed(() => {
  const parts = selectedId.value?.split('/') ?? [];
  return [{id: null, label: ROOT_NAME}, ...parts.map((label, index) => ({
    label, id: parts.slice(0, index + 1).join('/'),
  }))];
});
const hiddenCrumbs = computed(() => crumbs.value.length > 3 ? crumbs.value.slice(1, -2) : []);
const displayedCrumbs = computed(() => hiddenCrumbs.value.length
  ? [crumbs.value[0], {label: '…', id: null}, ...crumbs.value.slice(-2)]
  : crumbs.value);
const crumbMenu = computed(() => hiddenCrumbs.value.map(crumb => ({
  label: crumb.label, onClick: () => { selectedId.value = crumb.id; },
})));

const columns: TableColumn<RepoEntry>[] = [
  {
    key: 'name', header: 'Name', width: proportional(2, {minWidth: 240}), sortable: true,
    renderCell(entry) {
      const folder = entry.kind === 'folder';
      return h(HStack, {gap: 2, vAlign: 'center'}, () => [
        h(Icon, {
          icon: folder ? settingsIcons.FolderIcon : settingsIcons.DocumentIcon,
          size: 'sm', color: folder ? 'accent' : 'secondary', fill: folder ? 'currentColor' : 'none',
        }),
        h(Link, {href: '#', onClick: folder ? (event: MouseEvent) => {
          event.preventDefault();
          selectFolder(entry.id);
        } : undefined}, () => entry.name),
      ]);
    },
  },
  {
    key: 'message', header: 'Last commit message', width: proportional(3, {minWidth: 200}), sortable: true,
    renderCell: entry => h(Text, {color: 'secondary'}, () => entry.commitMessage),
  },
  {
    key: 'committed', header: 'Last commit date', width: pixel(160), align: 'end', sortable: true,
    renderCell: entry => h(Text, {color: 'secondary'}, () => commitAge(entry.committedAt)),
  },
];
const tableColumns = columns as unknown as TableColumn[];
const sortable = useTableSortableState<RepoEntry>({
  get data() { return data.value; },
  get sort() { return sortState.value; },
  onSortChange: next => { sortState.value = next; },
  comparators: {
    name: (a, b) => Number(b.kind === 'folder') - Number(a.kind === 'folder') || a.name.localeCompare(b.name),
    message: (a, b) => a.commitMessage.localeCompare(b.commitMessage),
    committed: (a, b) => a.committedAt - b.committedAt,
  },
});
const treeState = useTableTreeState<RepoEntry>({
  get data() { return data.value; },
  idKey: 'id',
  get expandedIds() { return expandedIds.value; },
  onExpandedIdsChange: ids => { if (!searching.value) manualExpandedIds.value = ids; },
  sortSiblings: sortable.applySort,
});
const visibleRows = computed(() => treeState.visibleData);
const rovingId = computed(() => visibleRows.value.some(row => row.id === focusedId.value)
  ? focusedId.value : visibleRows.value[0]?.id);
const treePlugin = useTableTreeData<RepoEntry>({
  getRowMeta: treeState.treeConfig.getRowMeta,
  onToggleItem: treeState.treeConfig.onToggleItem,
  get hasExpandableRows() { return treeState.treeConfig.hasExpandableRows; },
  hasExpandAllControl: true,
  get isAllExpanded() { return treeState.isAllExpanded; },
  onExpandAll: treeState.expandAll,
  onCollapseAll: treeState.collapseAll,
});
const sortPlugin = computed(() => useTableSortable<RepoEntry>(sortable.sortConfig));
const resizePlugin = useTableColumnResize<RepoEntry>({
  get columnWidths() { return columnWidths.value; },
  onColumnResizeEnd: updates => { columnWidths.value = {...columnWidths.value, ...updates}; },
  columns: tableColumns,
});

function moveFocus(id: string): void {
  focusedId.value = id;
  void nextTick(() => {
    for (const row of bodyEl.value?.querySelectorAll<HTMLElement>('tr[data-row-id]') ?? []) {
      if (row.dataset.rowId === id) {
        row.focus();
        break;
      }
    }
  });
}
function navigate(event: KeyboardEvent): void {
  if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
  const rows = visibleRows.value;
  if (!rows.length) return;
  const index = rows.findIndex(row => row.id === focusedId.value);
  const current = rows[index];
  const hasChildren = !!current?.children?.length;
  const expanded = current && expandedIds.value.has(current.id);
  let next: string | undefined;
  switch (event.key) {
    case 'ArrowDown': next = (rows[index + 1] ?? rows[0])?.id; break;
    case 'ArrowUp': next = rows[Math.max(0, index - 1)]?.id; break;
    case 'Home': next = rows[0]?.id; break;
    case 'End': next = rows.at(-1)?.id; break;
    case 'ArrowRight':
      if (!current) next = rows[0]?.id;
      else if (hasChildren && !expanded) setExpanded(current.id, true);
      else if (hasChildren) next = rows[index + 1]?.id;
      break;
    case 'ArrowLeft':
      if (!current) next = rows[0]?.id;
      else if (hasChildren && expanded) setExpanded(current.id, false);
      else if (current.id.includes('/')) next = current.id.slice(0, current.id.lastIndexOf('/'));
      break;
    default: return;
  }
  event.preventDefault();
  if (next && next !== focusedId.value) moveFocus(next);
}
const keyboardPlugin: TablePlugin<RepoEntry> = {
  rowModel: 'flat',
  transformTable: props => ({...props, htmlProps: {...props.htmlProps, onKeydown: navigate}}),
  transformBodyRow: (props, item) => ({
    ...props,
    htmlProps: {
      ...props.htmlProps,
      tabindex: item.id === rovingId.value ? 0 : -1,
      'data-row-id': item.id,
      'aria-selected': item.id === selectedId.value || undefined,
      onFocusin: () => { focusedId.value = item.id; },
      onClick: () => moveFocus(item.id),
    },
  }),
};
const plugins = computed(() => ({
  tree: treePlugin, sort: sortPlugin.value, resize: resizePlugin, keyboard: keyboardPlugin,
}) as unknown as Record<string, TablePlugin>);

function openSearch(): void {
  searchOpen.value = true;
  void nextTick(() => searchInput.value?.focus?.());
}
</script>

<template>
  <Layout height="auto" :content-width="1440">
    <template #header>
        <Toolbar :ref="setHeader" label="Repository" size="sm" :dividers="['bottom']" class="repo-header">
          <template #start>
            <HStack :gap="2" v-align="center">
              <VisuallyHidden><Heading :level="1">{{ ROOT_NAME }}</Heading></VisuallyHidden>
              <Breadcrumbs label="Folder path">
                <BreadcrumbItem
                  v-for="(crumb, index) in displayedCrumbs" :key="crumb.label === '…' ? 'ellipsis' : crumb.id ?? ROOT_NAME"
                  :is-current="index === displayedCrumbs.length - 1"
                  :menu="crumb.label === '…' ? crumbMenu : undefined"
                  :on-click="index < displayedCrumbs.length - 1 && crumb.label !== '…' ? () => selectedId = crumb.id : undefined">
                  {{ crumb.label }}
                </BreadcrumbItem>
              </Breadcrumbs>
              <Badge label="Public" variant="neutral" />
            </HStack>
          </template>
          <template #end>
            <template v-for="stat in socials" :key="stat.label">
              <IconButton v-if="narrowHeader && stat.icon" variant="secondary" size="sm"
                :icon="stat.icon" :label="`${stat.label}: ${stat.count}`" @click="demo(stat.message, `stat-${stat.label}`)" />
              <Button v-else size="sm" :label="stat.action" :icon="stat.icon" @click="demo(stat.message, `stat-${stat.label}`)">
                <template #end-content><Badge :label="stat.count" /></template>
              </Button>
            </template>
          </template>
        </Toolbar>
    </template>
    <template v-if="sidebarInline" #end>
      <LayoutPanel :width="296" :padding="4" role="complementary"
        label="About this repository" :is-scrollable="false">
        <RepositoryAbout />
      </LayoutPanel>
    </template>
    <template #content>
      <LayoutContent role="main" :padding="4">
        <EmptyState v-if="data.length === 0" title="No matching files"
          description="No file or folder in this project matches your search.">
          <template #actions><Button label="Clear search" variant="secondary" @click="query = ''" /></template>
        </EmptyState>
        <VStack v-else :ref="setBody" :gap="6">
            <SizeProvider value="sm">
              <HStack :gap="2" v-align="center" wrap="wrap">
                <DropdownMenu :button="{label: 'main', size: 'sm', icon: settingsIcons.ShareIcon}" :items="branchItems" has-chevron />
                <HStack :gap="1" v-align="center">
                  <template v-for="item in refs" :key="item.label">
                    <IconButton v-if="narrowBody && item.icon" variant="ghost" size="sm" :icon="item.icon"
                      :label="item.label" @click="demo(`Demo: the list of ${item.label.toLowerCase()} would open here`, item.label)" />
                    <Button v-else variant="ghost" size="sm" :label="item.label"
                      @click="demo(`Demo: the list of ${item.label.toLowerCase()} would open here`, item.label)" />
                  </template>
                </HStack>
                <StackItem size="fill">
                  <HStack :gap="2" h-align="end" v-align="center">
                    <Text v-if="searching && matchCount > 0" type="supporting" color="secondary">
                      {{ matchCount }} {{ matchCount === 1 ? 'result' : 'results' }}
                    </Text>
                    <IconButton v-if="narrowBody && !searchOpen && !query" variant="ghost" size="sm"
                      icon="search" label="Go to file" @click="openSearch" />
                    <TextInput v-else ref="searchInput" v-model:value="query" label="Go to file" is-label-hidden
                      placeholder="Go to file" start-icon="search" has-clear @blur="!query && (searchOpen = false)" />
                    <DropdownMenu :button="{label: 'Add file', size: 'sm'}" :items="addItems" has-chevron />
                    <Button label="Code" variant="primary" :icon="settingsIcons.CodeIcon"
                      @click="demo('Demo: clone and download options would open here', 'code')" />
                  </HStack>
                </StackItem>
              </HStack>
            </SizeProvider>

            <Card :padding="0">
              <Table :data="visibleRows" :columns="tableColumns" id-key="id" :plugins="plugins"
                density="compact" dividers="none" is-striped text-overflow="truncate" />
            </Card>

            <Card v-if="readme != null" :padding="0">
              <Section variant="transparent" :padding="0" :padding-block-start="1">
                <TabList :value="activeTab" :on-change="value => tab = value" role="tablist" size="sm" has-divider class="repo-readme-tabs">
                  <Tab value="readme" label="Readme" panel-id="repo-readme" />
                  <template v-if="selectedId == null">
                    <Tab value="conduct" label="Code of conduct" panel-id="repo-conduct" />
                    <Tab value="license" label="MIT license" panel-id="repo-license" />
                    <Tab value="security" label="Security" panel-id="repo-security" />
                  </template>
                </TabList>
              </Section>
              <Section variant="transparent" :padding="6" :id="`repo-${activeTab}`" role="tabpanel">
                <Markdown v-if="activeTab === 'readme'" :heading-level-start="2" content-align="center">{{ readme }}</Markdown>
                <Text v-else color="secondary">{{ tabPlaceholder[activeTab] }}</Text>
              </Section>
            </Card>

            <template v-if="!sidebarInline">
              <Divider />
              <RepositoryAbout />
            </template>
        </VStack>
      </LayoutContent>
    </template>
  </Layout>
</template>

<style scoped>
.repo-header {
  padding-inline: var(--spacing-1);
}
.repo-readme-tabs {
  padding-inline: var(--spacing-1);
}
:deep(tr[data-row-id][aria-selected='true']) {
  box-shadow: inset 0 0 0 100vmax var(--color-background-blue);
}
:deep(tr[data-row-id]:focus-visible) {
  outline: var(--focus-outline-width) var(--focus-outline-style) var(--focus-outline-color);
  outline-offset: calc(-1 * var(--focus-outline-width));
}
</style>
