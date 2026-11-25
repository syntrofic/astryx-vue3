<script setup lang="ts">
import {computed, h, ref, shallowRef, type VNodeChild} from 'vue';
import {useImperativeAlertDialog} from '@syntrofic/core/AlertDialog';
import {Avatar} from '@syntrofic/core/Avatar';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Center} from '@syntrofic/core/Center';
import {Dialog, DialogHeader} from '@syntrofic/core/Dialog';
import {Divider} from '@syntrofic/core/Divider';
import {DropdownMenu} from '@syntrofic/core/DropdownMenu';
import {Icon} from '@syntrofic/core/Icon';
import {Layout, LayoutContent, LayoutFooter, LayoutHeader, LayoutPanel} from '@syntrofic/core/Layout';
import {MetadataList, MetadataListItem} from '@syntrofic/core/MetadataList';
import {Popover} from '@syntrofic/core/Popover';
import {PowerSearch, type PowerSearchFilter} from '@syntrofic/core/PowerSearch';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';
import {ResizeHandle, useResizable} from '@syntrofic/core/Resizable';
import {Selector} from '@syntrofic/core/Selector';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {StatusDot} from '@syntrofic/core/StatusDot';
import {Table, pixel, proportional, useTableGroupedRows, type TableColumn, type TablePlugin} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {useToast} from '@syntrofic/core/Toast';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import {settingsIcons} from '../shared/settingsIcons';
import {
  allTasks, getGroupLabel, GROUP_BY_OPTIONS, powerSearchConfig, PRIORITY_COLOR,
  PRIORITY_LABEL, STATUS_DOT_VARIANT, STATUS_LABEL, type GroupByField, type TaskRow,
} from './taskData';

const showToast = useToast();
const confirm = useImperativeAlertDialog();
const Confirmation = () => confirm.element.value;
const filters = shallowRef<readonly PowerSearchFilter[]>([]);
const groupBy = ref<GroupByField>('status');
const collapsedGroups = shallowRef(new Set<string>());
const selectedTask = shallowRef<TaskRow | null>(null);
const dialogOpen = ref(false);
const title = ref('');
const project = ref('');
const status = ref('todo');
const priority = ref('none');
const detailPanel = useResizable({defaultSize: 360, minSize: 280, maxSize: 500});

const statusOptions = Object.entries(STATUS_LABEL)
  .filter(([id]) => id !== 'done').map(([value, label]) => ({value, label}));
const priorityOptions = Object.entries(PRIORITY_LABEL).map(([value, label]) => ({value, label}));

const ChartIcon = () => h('svg', {viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': 'true'}, [
  h('path', {d: 'M4 14h4v7H4zm6-5h4v12h-4zm6-6h4v18h-4z'}),
]);

function text(value: string, type: 'body' | 'supporting' = 'body', secondary = false) {
  return h(Text, {type, color: secondary ? 'secondary' : undefined, maxLines: type === 'body' ? 1 : undefined}, () => value);
}
function horizontal(children: VNodeChild[], gap: 2 | 3 = 2) {
  return h(HStack, {gap, vAlign: 'center'}, () => children);
}
function dot(task: TaskRow) {
  return h(StatusDot, {variant: STATUS_DOT_VARIANT[task.status], label: STATUS_LABEL[task.status]});
}
function actionMessage(task: TaskRow, action: string, body: string) {
  showToast({body, uniqueID: `${action}-${task.taskId}`});
}
function actionsFor(task: TaskRow) {
  const demo = (action: string) => actionMessage(task, action, `Demo: ${action} ${task.taskId} would happen here`);
  return h(DropdownMenu, {
    button: {label: 'Actions', size: 'sm', variant: 'ghost', icon: 'moreHorizontal', isIconOnly: true},
    hasChevron: false,
    items: [
      {label: 'Edit issue', icon: settingsIcons.ComposeIcon, onClick: () => actionMessage(task, 'edit', `Demo: editing ${task.taskId} would open here`)},
      {label: 'Assign to...', icon: settingsIcons.UserIcon, onClick: () => demo('assigning')},
      {label: 'Add label', icon: settingsIcons.TagIcon, onClick: () => demo('labeling')},
      {label: 'Duplicate', icon: 'copy', onClick: () => actionMessage(task, 'duplicate', `Demo: ${task.taskId} would be duplicated here`)},
      {label: 'Move to project', icon: 'chevronRight', onClick: () => demo('moving')},
      {type: 'divider'},
      {label: 'Delete issue', icon: settingsIcons.DeleteIcon, onClick: () => confirm.show({
        title: `Delete ${task.taskId}?`,
        description: "This demo won't delete anything.",
        actionLabel: 'Delete issue',
        onAction: () => {
          confirm.hide();
          actionMessage(task, 'delete', `Demo: ${task.taskId} would be deleted here`);
        },
      })},
    ],
  });
}

const columns: TableColumn<TaskRow>[] = [
  {key: 'status', header: h(VisuallyHidden, {}, () => 'Status'), width: pixel(44),
    renderCell: task => h(Center, {axis: 'horizontal'}, () => dot(task))},
  {key: 'title', header: 'Issue', width: proportional(1), renderCell: task => horizontal([
    h(Icon, {icon: ChartIcon, size: 'sm', color: PRIORITY_COLOR[task.priority]}),
    text(task.taskId, 'supporting', true), text(task.title),
    task.subtitle ? text(`› ${task.subtitle}`, 'body', true) : null,
  ], 3)},
  {key: 'project', header: 'Project', width: pixel(180),
    renderCell: task => task.project ? text(task.project) : text('—', 'supporting', true)},
  {key: 'created', header: 'Created', width: pixel(88), renderCell: task => text(task.created, 'supporting', true)},
  {key: 'updated', header: 'Updated', width: pixel(88), renderCell: task => text(task.updated, 'supporting', true)},
  {key: 'assignee', header: 'Assignee', width: pixel(88), renderCell: task => h(Avatar, {name: task.assignee, size: 'sm'})},
  {key: 'actions', header: h(VisuallyHidden, {}, () => 'Actions'), width: pixel(56), renderCell: actionsFor},
];

const tableColumns = columns as unknown as TableColumn[];

const filtered = computed(() => allTasks.filter(task => filters.value.every(filter => {
  const query = 'value' in filter.value ? filter.value.value : null;
  if (typeof query !== 'string') return true;
  const field = String(task[filter.field] ?? '');
  if (filter.operator === 'contains') return field.toLowerCase().includes(query.toLowerCase());
  return filter.operator !== 'is' || field === query;
})));

function setGroupBy(value: unknown): void {
  groupBy.value = value as GroupByField;
  collapsedGroups.value = new Set();
}
function toggleGroup(key: string): void {
  const next = new Set(collapsedGroups.value);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  collapsedGroups.value = next;
}
const grouped = computed(() => {
  const field = groupBy.value;
  return useTableGroupedRows<TaskRow>({
    data: filtered.value,
    groupBy: task => field === 'none' ? '' : getGroupLabel(field, String(task[field]) || '—'),
    collapsedGroups: collapsedGroups.value,
    onToggleGroup: toggleGroup,
    getRowKey: task => task.id,
    renderGroupHeader: (key, count) => horizontal([
      h(Text, {type: 'body', weight: 'bold'}, () => key),
      h(Badge, {label: String(count), variant: 'neutral'}),
    ]),
  });
});
const openTask: TablePlugin<TaskRow> = {
  rowModel: 'flat',
  transformBodyRow(props, task) {
    if (!task.id) return props;
    return {...props, htmlProps: {...props.htmlProps, onClick: (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (!target?.closest('button, a, [role="menuitem"]')) selectedTask.value = task;
    }}};
  },
};
const plugins = computed(() => (groupBy.value === 'none'
  ? {openTask} : {grouped: grouped.value.plugin, openTask}) as unknown as Record<string, TablePlugin>);
function tableRowId(row: Record<string, unknown>): string {
  return groupBy.value === 'none' ? String(row.id) : grouped.value.idKey(row as TaskRow);
}

function openCreate(): void {
  title.value = project.value = '';
  status.value = 'todo';
  priority.value = 'none';
  dialogOpen.value = true;
}
</script>

<template>
  <Layout height="fill">
    <template #header>
      <LayoutHeader has-divider :padding="4">
        <VStack :gap="4">
          <HStack :gap="3" v-align="center" wrap="wrap">
            <StackItem size="fill"><Heading :level="1">All Issues</Heading></StackItem>
            <Button label="Create issue" variant="primary" size="lg" @click="openCreate" />
          </HStack>
          <HStack :gap="2" v-align="center">
            <StackItem size="fill">
              <PowerSearch
                :config="powerSearchConfig"
                :filters="filters"
                :result-count="`${filtered.length} issue${filtered.length === 1 ? '' : 's'}`"
                placeholder="Filter issues..."
                @change="filters = $event" />
            </StackItem>
            <Popover placement="below" alignment="end" :width="320" label="Grouping options">
              <Button label="View Options" variant="secondary" size="md" />
              <template #content>
                <VStack :gap="4">
                  <RadioList label="Group by" :value="groupBy" @change="setGroupBy">
                    <RadioListItem v-for="option in GROUP_BY_OPTIONS" :key="option.value" v-bind="option" />
                  </RadioList>
                </VStack>
              </template>
            </Popover>
          </HStack>
        </VStack>
      </LayoutHeader>
    </template>
    <template #content>
      <LayoutContent role="main" :padding="0">
        <Table
          :data="groupBy === 'none' ? filtered : grouped.data"
          :columns="tableColumns"
          :id-key="tableRowId"
          :plugins="plugins"
          density="balanced" dividers="rows" text-overflow="truncate" has-hover />
      </LayoutContent>
    </template>
    <template v-if="selectedTask" #end>
        <ResizeHandle :resizable="detailPanel.props" is-reversed :is-always-visible="false" />
        <LayoutPanel has-divider :resizable="detailPanel.props" :padding="4" role="complementary" label="Task details">
          <VStack :gap="4">
            <HStack :gap="2" v-align="center">
              <StackItem size="fill"><Text type="supporting" color="secondary">{{ selectedTask.taskId }}</Text></StackItem>
              <Button label="Close panel" variant="ghost" size="sm" icon="close" is-icon-only @click="selectedTask = null" />
            </HStack>
            <VStack :gap="1">
              <Heading :level="3">{{ selectedTask.title }}</Heading>
              <Text v-if="selectedTask.subtitle" type="body" color="secondary">{{ selectedTask.subtitle }}</Text>
            </VStack>
            <MetadataList :label="{position: 'start'}">
              <MetadataListItem label="Status">
                <HStack :gap="2" v-align="center">
                  <StatusDot :variant="STATUS_DOT_VARIANT[selectedTask.status]" :label="STATUS_LABEL[selectedTask.status]" />
                  <Text type="body">{{ STATUS_LABEL[selectedTask.status] }}</Text>
                </HStack>
              </MetadataListItem>
              <MetadataListItem label="Priority">
                <HStack :gap="2" v-align="center">
                  <Icon :icon="ChartIcon" size="sm" :color="PRIORITY_COLOR[selectedTask.priority]" />
                  <Text type="body">{{ PRIORITY_LABEL[selectedTask.priority] }}</Text>
                </HStack>
              </MetadataListItem>
              <MetadataListItem label="Assignee">
                <HStack :gap="2" v-align="center">
                  <Avatar :name="selectedTask.assignee" size="sm" />
                  <Text type="body">{{ selectedTask.assignee }}</Text>
                </HStack>
              </MetadataListItem>
              <MetadataListItem label="Project">{{ selectedTask.project || '—' }}</MetadataListItem>
              <MetadataListItem label="Created">{{ selectedTask.created }}</MetadataListItem>
              <MetadataListItem label="Updated">{{ selectedTask.updated }}</MetadataListItem>
            </MetadataList>
            <template v-if="selectedTask.tags.length">
              <Divider />
              <VStack :gap="2">
                <Text type="label">Labels</Text>
                <HStack :gap="2">
                  <Badge v-for="tag in selectedTask.tags" :key="tag" variant="neutral" :label="tag" />
                </HStack>
              </VStack>
            </template>
          </VStack>
        </LayoutPanel>
    </template>
  </Layout>
  <Dialog :is-open="dialogOpen" @open-change="dialogOpen = $event">
    <Layout>
      <template #header><DialogHeader title="Create Issue" @open-change="dialogOpen = $event" /></template>
      <template #content>
        <LayoutContent :padding="4">
          <VStack :gap="4">
            <TextInput v-model:value="title" label="Title" placeholder="Issue title" />
            <Selector v-model:value="status" label="Status" :options="statusOptions" />
            <Selector v-model:value="priority" label="Priority" :options="priorityOptions" />
            <TextInput v-model:value="project" label="Project" placeholder="Project name" />
          </VStack>
        </LayoutContent>
      </template>
      <template #footer>
        <LayoutFooter has-divider>
          <HStack :gap="2" h-align="end">
            <Button label="Cancel" variant="secondary" size="md" @click="dialogOpen = false" />
            <Button label="Create" variant="primary" size="md" @click="dialogOpen = false" />
          </HStack>
        </LayoutFooter>
      </template>
    </Layout>
  </Dialog>
  <Confirmation />
</template>
