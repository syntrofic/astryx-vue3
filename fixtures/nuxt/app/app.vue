<script setup lang="ts">
import { CalendarDate } from '@internationalized/date'
import { SButton, SDatePicker, SDialog, SDrawer, SFocusGroup, SInput, SProgressBar, SSelect, STable, STextField } from '@syntrofic/ui'
import SCalendarYearPicker from '@syntrofic/ui/calendar-year-picker'

const query = ref('')
const categories = ref<string[]>(['design'])
const open = ref(false)
const release = shallowRef(new CalendarDate(2026, 11, 18))
const options = [
  { label: '设计', value: 'design' },
  { label: '产品', value: 'product' },
]
const rows = Array.from({ length: 100 }, (_, i) => ({ id: i + 1, title: `项目 ${i + 1}` }))
const columns = [{ key: 'title', label: '项目名称', rowHeader: true, value: (row: typeof rows[number]) => row.title }]
</script>

<template>
  <main style="max-width: 520px; margin: 20px auto; display: grid; gap: 12px">
    <h1>项目管理</h1>
    <SFocusGroup style="display: grid; gap: 8px">
      <STextField label="查找项目">
        <SInput v-model="query" />
      </STextField>
      <SSelect v-model="categories" multiple label="分类" name="category" :options="options" />
    </SFocusGroup>
    <SButton @click="open = true">归档项目</SButton>
    <SDialog v-model:open="open" title="归档项目？" dismiss-label="取消" />
    <SDatePicker v-model="release" locale="zh-CN" label="发布日期" trigger-text="日历" trigger-label="打开发布日期日历" />
    <SCalendarYearPicker :model-value="release" locale="zh-CN" label="归档年份" readonly />
    <SDrawer title="发布设置" dismiss-label="关闭设置">
      <template #trigger><SButton>查看发布设置</SButton></template>
      <SProgressBar label="同步进度" :value="72" locale="zh-CN" />
    </SDrawer>
    <STable
      label="项目列表"
      :rows="rows"
      :columns="columns"
      :row-key="row => row.id"
      :virtual="{ height: 238, estimatedRowHeight: 38 }"
    />
  </main>
</template>
