<script setup lang="ts">
import { CalendarDate } from '@internationalized/date'
import { SButton, SCalendar, SColorPicker, SDatePicker, SDialog, SDrawer, SFocusGroup, SInput, SProgressBar, SSelect, STable, STextField } from '@syntrofic/ui'
import SCalendarYearPicker from '@syntrofic/ui/calendar-year-picker'
import SColorInputGroup from '@syntrofic/ui/color-input-group'
import { I18nProvider, parseColor, type ColorValue } from '@syntrofic/ui/rac'

const query = ref('')
const categories = ref<string[]>(['design'])
const open = ref(false)
const release = shallowRef(new CalendarDate(2026, 11, 18))
const brand = shallowRef<ColorValue | null>(parseColor('#859589'))
const hex = ref('#859589')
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
    <SDatePicker v-model="release" locale="zh-CN" label="发布日期" trigger-text="日历" trigger-label="打开发布日期日历" :visible-duration="{ days: 5 }" />
    <SCalendar :model-value="release" locale="ar-SA-u-ca-islamic-umalqura" dir="rtl" label="发布周历" :visible-duration="{ weeks: 2 }" readonly />
    <SCalendarYearPicker :model-value="release" locale="zh-CN" label="归档年份" readonly />
    <SDrawer title="发布设置" dismiss-label="关闭设置">
      <template #trigger><SButton>查看发布设置</SButton></template>
      <SProgressBar label="同步进度" :value="72" locale="zh-CN" />
    </SDrawer>
    <I18nProvider locale="zh-CN">
      <STextField label="备用颜色">
        <SColorInputGroup>
          <SInput v-model="hex" />
          <template #end>HEX</template>
        </SColorInputGroup>
      </STextField>
      <SColorPicker v-model="brand" label="打开品牌色" field-label="品牌色值" done-label="完成取色" />
    </I18nProvider>
    <STable
      label="项目列表"
      :rows="rows"
      :columns="columns"
      :row-key="row => row.id"
      :virtual="{ height: 238, estimatedRowHeight: 38 }"
    />
  </main>
</template>
