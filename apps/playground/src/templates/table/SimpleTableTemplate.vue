<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, h, shallowRef} from 'vue';
import {AlertDialog} from '@syntrofic/core/AlertDialog';
import {Avatar} from '@syntrofic/core/Avatar';
import {Button} from '@syntrofic/core/Button';
import {DropdownMenu, type DropdownMenuOption} from '@syntrofic/core/DropdownMenu';
import {useClipboard} from '@syntrofic/core/hooks';
import {Icon} from '@syntrofic/core/Icon';
import {Layout, LayoutContent, LayoutHeader} from '@syntrofic/core/Layout';
import {MoreMenu} from '@syntrofic/core/MoreMenu';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {StatusDot} from '@syntrofic/core/StatusDot';
import {
  Table, TableSelectionToolbar, pixel, proportional, useTableSelection,
  useTableSelectionState, useTableSortable, useTableSortableState, type TableColumn,
} from '@syntrofic/core/Table';
import {Heading, Text} from '@syntrofic/core/Text';
import {useToast} from '@syntrofic/core/Toast';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import {shellIcon} from '../shared/shellIcons';
import {BlockIcon, CopyIcon, EditIcon, MoreHorizontalIcon, UserAddIcon} from './memberIcons';
import {
  ROLE_LABEL, ROLE_ORDER, STATUS_DOT_VARIANT, STATUS_LABEL, comparators, initialMembers,
  type MemberRow,
} from './members';

const DeleteIcon = shellIcon('DeleteIcon');
const DownloadIcon = shellIcon('DownloadIcon');
const MailIcon = shellIcon('MailIcon');
const toast = useToast();
const {copy} = useClipboard();
const members = shallowRef(initialMembers);
const selectedKeys = shallowRef<ReadonlySet<string>>(new Set());
const pendingRemoval = shallowRef<string[] | null>(null);
const removalTitle = shallowRef('');

const sorting = useTableSortableState<MemberRow>({
  get data() { return members.value; },
  defaultSort: [{sortKey: 'name', direction: 'ascending'}],
  comparators,
});
const sortedData = computed(() => sorting.sortedData);
const sortable = useTableSortable<MemberRow>({
  get sort() { return sorting.sort; },
  onSortChange: next => sorting.sortConfig.onSortChange(next),
});
const selection = computed(() => useTableSelectionState<MemberRow>({
  data: members.value,
  idKey: 'id',
  selectedKeys: selectedKeys.value,
  setSelectedKeys: next => {
    selectedKeys.value = typeof next === 'function' ? next(selectedKeys.value) : next;
  },
}));
const selectRows = useTableSelection<MemberRow>({
  getIsItemSelected: member => selection.value.selectionConfig.getIsItemSelected(member),
  onSelectItem: event => selection.value.selectionConfig.onSelectItem(event),
  onSelectAll: event => selection.value.selectionConfig.onSelectAll(event),
  getIsAllSelected: () => selection.value.selectionConfig.getIsAllSelected(),
  getIsIndeterminate: () => selection.value.selectionConfig.getIsIndeterminate?.() ?? false,
  getRowLabel: member => member.name,
});
const plugins = {selection: selectRows, sortable};

function pluralize(count: number): string {
  return `${count} member${count === 1 ? '' : 's'}`;
}

function updateMembers(ids: ReadonlySet<string>, patch: Partial<MemberRow>): void {
  members.value = members.value.map(member => ids.has(member.id) ? {...member, ...patch} : member);
}

function askRemoval(ids: string[]): void {
  const member = ids.length === 1 ? members.value.find(entry => entry.id === ids[0]) : undefined;
  removalTitle.value = ids.length === 1 ? `Remove ${member?.name ?? 'member'}?` : `Remove ${pluralize(ids.length)}?`;
  pendingRemoval.value = ids;
}

function confirmRemoval(): void {
  if (!pendingRemoval.value) return;
  const removed = new Set(pendingRemoval.value);
  members.value = members.value.filter(member => !removed.has(member.id));
  selectedKeys.value = new Set([...selectedKeys.value].filter(id => !removed.has(id)));
  pendingRemoval.value = null;
}

function onRemovalOpenChange(isOpen: boolean): void {
  if (!isOpen) pendingRemoval.value = null;
}

function inviteMember(): void {
  toast({body: 'Demo: the invite form would open here', uniqueID: 'invite-member'});
}

const bulkActions: DropdownMenuOption[] = [
  {
    label: 'Change role',
    items: ROLE_ORDER.map(role => ({
      label: ROLE_LABEL[role],
      onClick: () => updateMembers(selectedKeys.value, {role}),
    })),
  },
  {
    label: 'Export',
    icon: DownloadIcon,
    onClick: () => toast({
      body: `Demo: ${pluralize(selectedKeys.value.size)} would be exported here`,
      uniqueID: 'export-members',
    }),
  },
];

function rowActions(member: MemberRow): DropdownMenuOption[] {
  return [
    {
      label: 'Edit member', icon: EditIcon,
      onClick: () => toast({body: `Demo: editing ${member.name} would open here`, uniqueID: `edit-${member.id}`}),
    },
    {
      label: 'Copy email', icon: CopyIcon,
      onClick: async () => {
        const copied = await copy(member.email);
        toast({
          body: copied ? `Copied ${member.email}` : `Could not copy ${member.email}`,
          uniqueID: `copy-${member.id}`,
        });
      },
    },
    {
      label: 'Resend invite', icon: MailIcon, isDisabled: member.status !== 'invited',
      onClick: () => toast({
        body: `Demo: the invite would be resent to ${member.email} here`,
        uniqueID: `resend-${member.id}`,
      }),
    },
    {
      label: member.status === 'suspended' ? 'Reactivate member' : 'Suspend member',
      icon: BlockIcon,
      isDisabled: member.status === 'invited',
      onClick: () => updateMembers(new Set([member.id]), {
        status: member.status === 'suspended' ? 'active' : 'suspended',
      }),
    },
    {type: 'divider'},
    {
      label: 'Remove member', icon: DeleteIcon, variant: 'destructive',
      onClick: () => askRemoval([member.id]),
    },
  ];
}

const columns: TableColumn<MemberRow>[] = [
  {
    key: 'name', header: 'Name', width: proportional(1), sortable: true,
    renderCell: member => h(HStack, {gap: 3, vAlign: 'center'}, () => [
      h(Avatar, {name: member.name, size: 'sm'}),
      h(Text, {type: 'body', maxLines: 1}, () => member.name),
    ]),
  },
  {
    key: 'email', header: 'Email', width: proportional(1), sortable: true,
    renderCell: member => h(Text, {type: 'body', color: 'secondary', maxLines: 1}, () => member.email),
  },
  {
    key: 'role', header: 'Role', width: pixel(112), sortable: true,
    renderCell: member => h(Text, {type: 'body'}, () => ROLE_LABEL[member.role]),
  },
  {
    key: 'team', header: 'Team', width: pixel(128), sortable: true,
    renderCell: member => h(Text, {type: 'body', maxLines: 1}, () => member.team),
  },
  {
    key: 'status', header: 'Status', width: pixel(128), sortable: true,
    renderCell: member => h(HStack, {gap: 2, vAlign: 'center'}, () => [
      h(StatusDot, {variant: STATUS_DOT_VARIANT[member.status], label: STATUS_LABEL[member.status]}),
      h(Text, {type: 'body'}, () => STATUS_LABEL[member.status]),
    ]),
  },
  {
    key: 'lastActive', header: 'Last active', width: pixel(112), sortable: true,
    renderCell: member => h(Text, {type: 'supporting', color: 'secondary'}, () => member.lastActive),
  },
  {
    key: 'actions',
    header: h(VisuallyHidden, () => 'Actions'),
    width: pixel(56),
    renderCell: member => h(DropdownMenu, {
      button: {
        label: `Actions for ${member.name}`, variant: 'ghost', size: 'sm',
        icon: h(Icon, {icon: MoreHorizontalIcon, size: 'sm'}), isIconOnly: true,
      },
      hasChevron: false,
      alignment: 'end',
      items: rowActions(member),
    }),
  },
];
</script>

<template>
  <Layout height="fill">
    <template #header>
      <LayoutHeader has-divider :padding="4">
        <VStack :gap="4">
          <HStack wrap="wrap" :gap="3" v-align="center">
            <StackItem size="fill">
              <Heading :level="1">Members</Heading>
            </StackItem>
            <Button label="Invite member" variant="primary" size="lg" @click="inviteMember">
              <template #icon><Icon :icon="UserAddIcon" /></template>
            </Button>
          </HStack>
          <TableSelectionToolbar v-if="selection.selectionState.hasSelection" :selection="selection.selectionState">
            <template #start>
              <Button label="Remove" variant="ghost" @click="askRemoval([...selectedKeys])">
                <template #icon><Icon :icon="DeleteIcon" /></template>
              </Button>
              <MoreMenu label="More bulk actions" :items="bulkActions" />
            </template>
          </TableSelectionToolbar>
          <Text v-else type="supporting" color="secondary">{{ pluralize(members.length) }}</Text>
        </VStack>
      </LayoutHeader>
    </template>
    <template #content>
      <LayoutContent role="main" :padding="0">
        <Table
          :data="sortedData"
          :columns="columns"
          id-key="id"
          density="balanced"
          dividers="rows"
          text-overflow="truncate"
          has-hover
          :plugins="plugins" />
      </LayoutContent>
    </template>
  </Layout>
  <AlertDialog
    :is-open="pendingRemoval !== null"
    :title="removalTitle"
    description="They lose access to this workspace right away. You can invite them again later."
    action-label="Remove"
    :on-open-change="onRemovalOpenChange"
    :on-action="confirmRemoval" />
</template>
