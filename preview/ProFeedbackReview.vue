<script setup lang="ts">
import { ref } from 'vue'
import { SButton, SMotionText, SNumberValue, SPressableFeedback, STrendChip } from '../src'

defineProps<{ id: string }>()
const updated = ref(false)
const positive = ref(true)
const report = ref('')
const percent: Intl.NumberFormatOptions = { style: 'percent', maximumFractionDigits: 1, signDisplay: 'exceptZero' }
const directions = { up: '上升', down: '下降', neutral: '持平' }
</script>

<template>
  <div v-if="id === 'WP.number-value'" class="review__stack">
    <dl class="feedback-showcase">
      <div><dt>本月收入</dt><dd><SNumberValue :value="updated ? 1001 : 999" locale="zh-CN" :formatOptions="{ style: 'currency', currency: 'CNY', maximumFractionDigits: 0 }" :reserve="8" /></dd></div>
      <div><dt>交付完成率</dt><dd><SNumberValue :value="updated ? .98 : .923" locale="zh-CN" :formatOptions="{ style: 'percent', minimumFractionDigits: 1 }" :reserve="8" /></dd></div>
      <div><dt>页面访问</dt><dd><SNumberValue :value="48261" locale="zh-CN" :formatOptions="{ notation: 'compact' }" /></dd></div>
      <div><dt>今日新增</dt><dd><SNumberValue :value="108" :formatOptions="{ signDisplay: 'always' }" suffix="个" /></dd></div>
      <div><dt>累计下载</dt><dd><SNumberValue :value="22500101" locale="de-DE" motion="none" /></dd></div>
      <div><dt>剩余储存</dt><dd><SNumberValue :value="256" :formatOptions="{ style: 'unit', unit: 'gigabyte', unitDisplay: 'short' }" /></dd></div>
      <div><dt>估算支出</dt><dd><SNumberValue :value="3867.24" prefix="约" suffix="元" :formatOptions="{ maximumFractionDigits: 1 }" /></dd></div>
      <div><dt>数据校验</dt><dd><SNumberValue :value="9007199254740993n" :reserve="17" /></dd></div>
    </dl>
    <SButton size="sm" variant="secondary" @click="updated = !updated">切换数据</SButton>
  </div>
  <div v-else-if="id === 'WP.trend-chip'" class="review__stack">
    <dl class="feedback-showcase">
      <div><dt>新增订阅</dt><dd><STrendChip :value="positive ? .074 : -.038" :formatOptions="percent" :directionLabels="directions" :reserve="5" suffix="较上周" /></dd></div>
      <div><dt>退款率</dt><dd><STrendChip :value="-.011" :formatOptions="percent" :directionLabels="directions" positive="down" variant="solid" /></dd></div>
      <div><dt>库存差异</dt><dd><STrendChip :value="0" :directionLabels="directions" suffix="件" variant="outline" /></dd></div>
      <div><dt>支持请求</dt><dd><STrendChip :value="12" :directionLabels="directions" :indicator="false" suffix="件" variant="plain" /></dd></div>
      <div><dt>处理时延</dt><dd><STrendChip :value="-4" :directionLabels="directions" positive="down" size="lg" suffix="毫秒" /></dd></div>
      <div><dt>回访增长</dt><dd><STrendChip :value="2" :directionLabels="directions" size="md" prefix="增加" suffix="家" /></dd></div>
    </dl>
    <SButton size="sm" variant="secondary" @click="positive = !positive">切换趋势</SButton>
  </div>
  <div v-else-if="id === 'WP.pressable-feedback'" class="review__stack">
    <div class="review__row">
      <SPressableFeedback as-child @click="report = '已保存'"><SButton variant="secondary">保存</SButton></SPressableFeedback>
      <SPressableFeedback as-child effect="ripple" @click="report = '已标记'"><SButton variant="secondary">从按压处扩散</SButton></SPressableFeedback>
      <SPressableFeedback as-child effect="scale" @click="report = '已添加'"><SButton variant="secondary">轻缩反馈</SButton></SPressableFeedback>
      <SPressableFeedback as-child disabled @click="report = '已删除'"><SButton variant="ghost">不可用操作</SButton></SPressableFeedback>
    </div>
    <div class="review__row">
      <SPressableFeedback as-child effect="hold" :duration="950" @complete="report = '已确认归档'">
        <SButton variant="danger">按住确认归档</SButton>
      </SPressableFeedback>
      <SPressableFeedback as-child effect="progress" sweep="up" :duration="680" @complete="report = '已完成校验'">
        <SButton variant="secondary">校验更新</SButton>
      </SPressableFeedback>
    </div>
    <p class="review__result"><SMotionText :value="report" announce /></p>
  </div>
</template>
