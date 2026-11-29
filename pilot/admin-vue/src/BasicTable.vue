<script setup lang="ts">
import {h} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {Table, type TableColumn} from '@syntrofic/core/Table';
import StatusBadge from './StatusBadge.vue';
import {bytes, time, type RecordRow, type Section} from './shared';

const props = defineProps<{
  records: RecordRow[];
  type: Section;
}>();
const emit = defineEmits<{
  open: [type: Section, id: string];
}>();

function columns(type: Section): TableColumn<RecordRow>[] {
  return [
    {
      key: 'title',
      header: type === '/users' ? '用户编号' : '名称',
      renderCell: row => h(Button, {
        label: row.title || row.id,
        variant: 'ghost',
        size: 'sm',
        onClick: () => emit('open', type, row.id),
      }),
    },
    {key: 'status', header: '状态', renderCell: row => h(StatusBadge, {value: row.status})},
    {key: 'created_at', header: '创建时间', renderCell: row => time(row.created_at)},
    {
      key: 'used_bytes',
      header: '已用空间',
      renderCell: row => row.used_bytes === undefined && row.storage_bytes == null
        ? '—'
        : bytes(row.used_bytes ?? row.storage_bytes),
    },
  ];
}
</script>

<template>
  <div v-if="props.records.length" class="table-scroll">
    <Table id-key="id" :data="props.records" :columns="columns(props.type)" has-hover />
  </div>
  <EmptyState v-else title="暂无记录" is-compact />
</template>
