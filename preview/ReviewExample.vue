<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, ref } from 'vue'
import {
  SAlert, SAvatar, SBadge, SButton, SButtonGroup, SCard, SCheckbox, SCheckboxGroup, SChip, SCloseButton,
  SDescription, SDialog, SErrorMessage, SFieldset, SFocusGroup, SForm, SInput, SInputGroup, SLabel,
  SMotionText, SRadio, SRadioGroup, SSelect, SSeparator, SSkeleton, SSpinner, SSurface, SSwitch,
  SSwitchGroup, STable, STabs, STextArea, STextField, STooltip,
} from '../src'
import type { TableColumn, TableKey } from '../src'
import CollectionsReview from './CollectionsReview.vue'
import { proChatActionExamples, proPromptExamples } from './review-catalog'
import { colorExamples, dateInputExamples, overlayFeedbackExamples, proActivityExamples, proAppShellExamples, proCardsBoardExamples, proChartExamples, proChatExamples, proCollectionsExamples, proComposedExamples, proContentExamples, proDataDisplayExamples, proFeedbackExamples, proFormControlsExamples, proItemKpiExamples, proNavigationExamples, proSettingsExamples } from './review-catalog'

defineProps<{ id: string }>()

const DateInputsReview = defineAsyncComponent(() => import('./DateInputsReview.vue'))
const OverlayFeedbackReview = defineAsyncComponent(() => import('./OverlayFeedbackReview.vue'))
const ColorReview = defineAsyncComponent(() => import('./ColorReview.vue'))
const RacReview = defineAsyncComponent(() => import('./RacReview.vue'))
const ProFeedbackReview = defineAsyncComponent(() => import('./ProFeedbackReview.vue'))
const ProSettingsReview = defineAsyncComponent(() => import('./ProSettingsReview.vue'))
const ProFormControlsReview = defineAsyncComponent(() => import('./ProFormControlsReview.vue'))
const ProContentReview = defineAsyncComponent(() => import('./ProContentReview.vue'))
const ProNavigationReview = defineAsyncComponent(() => import('./ProNavigationReview.vue'))
const ProAppShellReview = defineAsyncComponent(() => import('./ProAppShellReview.vue'))
const ProComposedReview = defineAsyncComponent(() => import('./ProComposedReview.vue'))
const ProDataDisplayReview = defineAsyncComponent(() => import('./ProDataDisplayReview.vue'))
const ProCollectionsReview = defineAsyncComponent(() => import('./ProCollectionsReview.vue'))
const ProCardsBoardReview = defineAsyncComponent(() => import('./ProCardsBoardReview.vue'))
const ProItemKpiReview = defineAsyncComponent(() => import('./ProItemKpiReview.vue'))
const ProActivityReview = defineAsyncComponent(() => import('./ProActivityReview.vue'))
const ProMapReview = defineAsyncComponent(() => import('./ProMapReview.vue'))
const ProChartsReview = defineAsyncComponent(() => import('./ProChartsReview.vue'))
const ProChatReview = defineAsyncComponent(() => import('./ProChatReview.vue'))
const ProChatActionsReview = defineAsyncComponent(() => import('./ProChatActionsReview.vue'))
const ProPromptReview = defineAsyncComponent(() => import('./ProPromptReview.vue'))
const name = ref('品牌资源库')
const note = ref('')
const textError = computed(() => name.value.trim() ? undefined : '请输入项目名称。')
const checked = ref(false)
const enabled = ref(true)
const topics = ref<readonly string[]>(['design'])
const visibility = ref('team')
const notices = ref<readonly string[]>(['email'])
const open = ref(false)
const working = ref(false)
const showing = ref(true)
const result = ref('')
const tab = ref('overview')
const kind = ref('design')
const categories = ref<string[]>(['design'])
const selection = ref<readonly TableKey[]>([])
const virtualTable = ref(false)
const nameEdit = ref('设计文件 1')
const date = ref('2026-11-20')
let pending: ReturnType<typeof setTimeout> | undefined

const options = [
  { value: 'design', label: '设计', group: '项目分类' },
  { value: 'product', label: '产品', group: '项目分类' },
  { value: 'engineering', label: '工程', group: '项目分类' },
  { value: 'archive', label: '归档分类', group: '其他', disabled: true },
]
const tabs = [
  { value: 'overview', label: '概况' }, { value: 'files', label: '文件' }, { value: 'activity', label: '动态', disabled: true },
]
const files = [
  { id: 1, name: '品牌规范', editor: '林舟', size: 1.3 },
  { id: 2, name: '组件规范', editor: '周昱', size: 2.6 },
  { id: 3, name: '产品说明', editor: '许然', size: 0.8 },
]
const columns: TableColumn<(typeof files)[number]>[] = [
  { key: 'name', label: '文件名', rowHeader: true, value: row => row.name },
  { key: 'editor', label: '负责人', value: row => row.editor },
  { key: 'size', label: '大小（MB）', value: row => row.size, sortable: true, align: 'end' },
]
const longList = Array.from({ length: 2_000 }, (_, index) => ({
  id: index + 1,
  name: `设计文件 ${index + 1}`,
  editor: files[index % files.length].editor,
  size: (index % 80 + 1) / 10,
}))

function save() {
  if (working.value) return
  working.value = true
  pending = setTimeout(() => {
    working.value = false
    result.value = '已保存'
  }, 700)
}

function submit(_: SubmitEvent, data: FormData) {
  const labels = data.getAll('topics').map(key => options.find(option => option.value === key)?.label ?? key)
  result.value = `${data.get('name')} · ${labels.join('、')} · ${data.get('visibility') === 'team' ? '团队可见' : '仅自己'}`
}

function submitCategories(_: SubmitEvent, data: FormData) {
  const labels = data.getAll('categories').map(key => options.find(option => option.value === key)?.label ?? key)
  result.value = `已查询：${labels.join('、') || '所有分类'}`
}

onBeforeUnmount(() => clearTimeout(pending))
</script>

<template>
  <template v-if="id === 'W.button'">
    <div class="review__row">
      <SButton :loading="working" @click="save">保存修改</SButton>
      <SButton variant="secondary" @click="result = '已打开预览'">预览</SButton>
      <SButton variant="danger" disabled>删除项目</SButton>
    </div>
    <p class="review__result"><SMotionText :value="result" announce /></p>
  </template>

  <template v-else-if="id === 'W.button-group'">
    <SButtonGroup label="对齐方式" variant="secondary" size="sm">
      <SButton @click="result = '左对齐'">左对齐</SButton>
      <SButton @click="result = '居中'">居中</SButton>
      <SButton @click="result = '右对齐'">右对齐</SButton>
    </SButtonGroup>
    <p class="review__result"><SMotionText :value="result" announce /></p>
  </template>

  <template v-else-if="id === 'W.close-button'">
    <div class="review__row">
      <span>预览窗口</span>
      <SCloseButton label="关闭预览窗口" @click="result = '预览窗口已关闭'" />
    </div>
    <p class="review__result"><SMotionText :value="result" announce /></p>
  </template>

  <div v-else-if="id === 'W.checkbox'" class="review__stack">
    <SCheckbox v-model="checked">选择品牌资源库</SCheckbox>
    <SCheckbox :indeterminate="true">部分文件已选择</SCheckbox>
    <SCheckbox disabled>供应商合同</SCheckbox>
  </div>

  <SCheckboxGroup v-else-if="id === 'W.checkbox-group'" v-model="topics" label="订阅内容" description="可选择多项。" name="topics">
    <SCheckbox value="design">设计更新</SCheckbox>
    <SCheckbox value="product">产品公告</SCheckbox>
    <SCheckbox value="engineering" disabled>工程公告</SCheckbox>
  </SCheckboxGroup>

  <template v-else-if="id === 'W.description'">
    <SInput v-model="name" label="项目名称" aria-describedby="review-description" />
    <SDescription id="review-description">名称将出现在团队项目列表。</SDescription>
  </template>

  <template v-else-if="id === 'W.error-message'">
    <SButton variant="secondary" @click="result = '保存失败，请重试。'">模拟保存失败</SButton>
    <div class="review__result"><SErrorMessage v-if="result" announce>{{ result }}</SErrorMessage></div>
  </template>

  <STextField v-else-if="id === 'W.field-error'" label="项目名称" error="项目名称已存在。">
    <SInput v-model="name" />
  </STextField>

  <SFieldset v-else-if="id === 'W.fieldset'" legend="项目基本信息" description="归档期间暂停修改。" disabled>
    <SInput v-model="name" label="名称" />
    <SInput v-model="date" label="归档日期" />
  </SFieldset>

  <SForm v-else-if="id === 'W.form'" @submit="submit" @reset="result = ''">
    <SFocusGroup class="review__stack">
      <STextField label="项目名称" description="用于团队列表。" :error="textError" required>
        <SInput v-model="name" name="name" />
      </STextField>
      <STextArea v-model="note" label="项目备注" name="note" auto-grow :rows="2" :max-rows="5" />
    </SFocusGroup>
    <SCheckboxGroup v-model="topics" label="订阅内容" name="topics" required required-message="至少选择一项。">
      <SCheckbox value="design">设计更新</SCheckbox>
      <SCheckbox value="product">产品公告</SCheckbox>
    </SCheckboxGroup>
    <SRadioGroup v-model="visibility" label="可见范围" name="visibility" required orientation="horizontal">
      <SRadio value="team">团队可见</SRadio>
      <SRadio value="private">仅自己</SRadio>
    </SRadioGroup>
    <div class="review__row">
      <SButton type="submit">保存</SButton>
      <SButton type="reset" variant="secondary">重置</SButton>
    </div>
    <p class="review__result">{{ result }}</p>
  </SForm>

  <SFocusGroup v-else-if="id === 'W.input'" class="review__stack">
    <SInput v-model="name" label="项目名称" autocomplete="organization" />
    <SInput type="email" label="联系邮箱" placeholder="name@example.com" autocomplete="email" />
  </SFocusGroup>

  <STextField v-else-if="id === 'W.input-group'" label="工作区路径">
    <SInputGroup>
      <template #start>syntrofic.com/</template>
      <SInput v-model="name" />
      <template #end><SButton variant="ghost" size="sm" @click="name = ''">清除</SButton></template>
    </SInputGroup>
  </STextField>

  <template v-else-if="id === 'W.label'">
    <SLabel for="review-name">项目名称</SLabel>
    <SInput id="review-name" v-model="name" />
  </template>

  <SRadioGroup v-else-if="id === 'W.radio-group' || id === 'W.export.radio'" v-model="visibility" label="可见范围" name="visibility">
    <SRadio value="team">团队可见</SRadio>
    <SRadio value="private">仅自己</SRadio>
    <SRadio value="external" disabled>公开</SRadio>
  </SRadioGroup>

  <STextArea v-else-if="id === 'W.text-area'" v-model="note" label="项目备注" description="可输入多行。" :rows="2" :max-rows="5" auto-grow />

  <STextField v-else-if="id === 'W.text-field'" label="项目名称" description="名称将出现在团队列表。" :error="textError" required>
    <SInput v-model="name" />
  </STextField>

  <STabs v-else-if="id === 'W.tabs'" v-model="tab" label="项目详情" :tabs="tabs" activation="manual">
    <template #panel="{ tab: panel }">
      <SSurface class="review__block" tone="sage">
        {{ panel.value === 'overview' ? '本项目保存品牌设计规范及发布资料。' : '品牌手册、字体授权和发布素材。' }}
      </SSurface>
    </template>
  </STabs>

  <template v-else-if="id === 'W.modal'">
    <SButton @click="open = true">归档项目</SButton>
    <SDialog v-model:open="open" title="归档项目？" description="「品牌资源库」归档后可恢复。">
      <template #footer="{ close }">
        <SButton variant="secondary" size="sm" autofocus @click="close">取消</SButton>
        <SButton variant="danger" size="sm" @click="close(); result = '项目已归档'">归档项目</SButton>
      </template>
    </SDialog>
    <p class="review__result"><SMotionText :value="result" announce /></p>
  </template>

  <STooltip v-else-if="id === 'W.tooltip'" text="保留历史记录，可在归档中恢复。" side="bottom">
    <template #trigger><SButton variant="secondary">归档说明</SButton></template>
  </STooltip>

  <div v-else-if="id === 'W.switch'" class="review__stack">
    <SSwitch v-model="enabled">邮件提醒</SSwitch>
    <SSwitch disabled>外部共享</SSwitch>
  </div>

  <SAlert v-else-if="id === 'W.alert'" tone="warning" title="授权即将到期" description="字体授权将于 11 月 30 日到期。">
    <template #actions>
      <SButton size="sm" variant="ghost" class="review__wide-action" @click="result = '已请求续期'">
        <SMotionText :value="result || '申请续期'" />
      </SButton>
    </template>
  </SAlert>

  <template v-else-if="id === 'W.skeleton'">
    <SButton variant="secondary" size="sm" @click="showing = !showing">
      <SMotionText :value="showing ? '显示内容' : '显示占位'" />
    </SButton>
    <SSkeleton :loading="showing" shape="block">
      <SSurface class="review__block" tone="sage">项目包含品牌手册与授权文件。</SSurface>
    </SSkeleton>
  </template>

  <div v-else-if="id === 'W.spinner'" class="review__row">
    <SSpinner size="sm" decorative />
    <SSpinner size="lg" label="正在生成项目预览" />
    <span>正在生成项目预览</span>
  </div>

  <SCard v-else-if="id === 'W.card'">
    <template #header><strong>品牌资源库</strong></template>
    标志、字体和发布素材。
    <template #footer>
      <SButton size="sm" variant="secondary" class="review__wide-action" @click="result = '已打开资料'">
        <SMotionText :value="result || '打开资料'" />
      </SButton>
    </template>
  </SCard>

  <div v-else-if="id === 'W.separator'" class="review__row">
    团队资料 <SSeparator orientation="vertical" decorative /> 品牌资源库
  </div>

  <div v-else-if="id === 'W.surface'" class="review__columns">
    <SSurface class="review__block" tone="sage">品牌资源库</SSurface>
    <SSurface class="review__block" tone="blue">项目文档</SSurface>
  </div>

  <div v-else-if="id === 'W.avatar'" class="review__row">
    <SAvatar name="林舟" />
    <span>林舟</span>
  </div>

  <div v-else-if="id === 'W.badge'" class="review__row">
    <span>未读通知</span><SBadge tone="accent">3</SBadge>
  </div>

  <template v-else-if="id === 'W.chip'">
    <div class="review__row">
      <SChip label="项目规范" selected />
      <SChip v-if="showing" label="设计" removable remove-label="移除设计标签" @remove="showing = false" />
    </div>
    <div class="review__result">
      <SButton variant="ghost" size="sm" :aria-disabled="showing || undefined" @click="showing = true">恢复标签</SButton>
    </div>
  </template>

  <SSwitchGroup v-else-if="id === 'W.export.switch-group'" v-model="notices" label="通知渠道" name="channel">
    <SSwitch value="email">邮件通知</SSwitch>
    <SSwitch value="inbox">站内通知</SSwitch>
  </SSwitchGroup>

  <SForm v-else-if="id === 'W.select'" @submit="submitCategories" @reset="result = ''">
    <div class="review__columns">
      <SSelect v-model="kind" name="category" label="项目分类" :options="options" locale="zh-CN" />
      <SSelect v-model="categories" name="categories" multiple clearable clear-label="清除分类" label="浏览分类" :options="options" placeholder="选择分类" locale="zh-CN" />
    </div>
    <div class="review__row">
      <SButton size="sm" type="submit">查询</SButton>
      <SButton size="sm" type="reset" variant="secondary">重置</SButton>
    </div>
    <p class="review__result">{{ result }}</p>
  </SForm>

  <template v-else-if="id === 'W.table'">
    <SCheckbox v-model="virtualTable">查看 2,000 行</SCheckbox>
    <STable
      :key="String(virtualTable)"
      v-model:selected="selection"
      label="文件列表"
      :rows="virtualTable ? longList : files"
      :columns="columns"
      :row-key="row => virtualTable ? `long:${row.id}` : row.id"
      :row-label="row => `选择${row.name}`"
      selection-mode="multiple"
      select-all-label="选择当前列表所有文件"
      :page-size="virtualTable ? undefined : 2"
      :virtual="virtualTable ? { height: 310, estimatedRowHeight: 39, minWidth: 415 } : undefined"
      previous-label="上一页"
      next-label="下一页"
      locale="zh-CN"
    >
      <template #cell="{ row, column, value }">
        <SInput v-if="virtualTable && row.id === 1 && column.key === 'name'" v-model="nameEdit" aria-label="编辑第一行文件名" />
        <template v-else>{{ value }}</template>
      </template>
    </STable>
  </template>
  <DateInputsReview v-else-if="dateInputExamples.has(id)" :id="id" />
  <OverlayFeedbackReview v-else-if="overlayFeedbackExamples.has(id)" :id="id" />
  <ColorReview v-else-if="colorExamples.has(id)" :id="id" />
  <ProFeedbackReview v-else-if="proFeedbackExamples.has(id)" :id="id" />
  <ProSettingsReview v-else-if="proSettingsExamples.has(id)" :id="id" />
  <ProFormControlsReview v-else-if="proFormControlsExamples.has(id)" :id="id" />
  <ProContentReview v-else-if="proContentExamples.has(id)" :id="id" />
  <ProNavigationReview v-else-if="proNavigationExamples.has(id)" :id="id" />
  <ProAppShellReview v-else-if="proAppShellExamples.has(id)" :id="id" />
  <ProComposedReview v-else-if="proComposedExamples.has(id)" :id="id" />
  <ProDataDisplayReview v-else-if="proDataDisplayExamples.has(id)" :id="id" />
  <ProCollectionsReview v-else-if="proCollectionsExamples.has(id)" :id="id" />
  <ProCardsBoardReview v-else-if="proCardsBoardExamples.has(id)" :id="id" />
  <ProItemKpiReview v-else-if="proItemKpiExamples.has(id)" :id="id" />
  <ProMapReview v-else-if="id === 'WP.map'" />
  <ProActivityReview v-else-if="proActivityExamples.has(id)" :id="id" />
  <ProChartsReview v-else-if="proChartExamples.has(id)" :id="id" />
  <ProChatReview v-else-if="proChatExamples.has(id)" :id="id" />
  <ProChatActionsReview v-else-if="proChatActionExamples.has(id)" :id="id" />
  <ProPromptReview v-else-if="proPromptExamples.has(id)" :id="id" />
  <RacReview v-else-if="id === 'W.export.rac'" />
  <CollectionsReview v-else :id="id" />
</template>
