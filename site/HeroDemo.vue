<script setup lang="ts">
import { computed, ref } from 'vue'
import SAreaChart from '../src/components/SAreaChart.vue'
import SBadge from '../src/components/SBadge.vue'
import SButton from '../src/components/SButton.vue'
import SCheckbox from '../src/components/SCheckbox.vue'
import SProgressBar from '../src/components/SProgressBar.vue'
import SSwitch from '../src/components/SSwitch.vue'
import type { ChartSeries } from '../src/charts/types'

const week = ref(true)
const reminders = ref(true)
const completed = ref([true, false, false])
const tasks = ['验收品牌规范', '更新组件文档', '准备发布预览']
const values = computed(() => (week.value ? [24, 33, 30, 55, 51, 68, 76] : [13, 30, 28, 40, 56, 64, 76])
  .map((value, index) => ({ label: (week.value ? '周' : '第') + (index + 1), values: { progress: value } })))
const series: ChartSeries[] = [{ key: 'progress', label: '项目进度', color: '#63886d', curve: 'smooth', gradient: true }]
</script>

<template>
  <div class="demo-composition">
    <section class="dashboard-card" aria-label="项目进度演示">
      <div class="dashboard-header">
        <span class="dashboard-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="4" y="5" width="16" height="14" rx="3" /><path d="M8 15v-3m4 3V9m4 6v-4" /></svg>
        </span>
        <div><strong>交付工作台</strong><small>项目进度</small></div>
        <SBadge tone="success">进行中</SBadge>
      </div>
      <div class="dashboard-pulse">
        <strong>76<span>%</span></strong>
        <div class="dashboard-period" aria-label="图表时间范围">
          <SButton size="sm" :variant="week ? 'secondary' : 'ghost'" :aria-pressed="week" @click="week = true">周</SButton>
          <SButton size="sm" :variant="week ? 'ghost' : 'secondary'" :aria-pressed="!week" @click="week = false">月</SButton>
        </div>
      </div>
      <SAreaChart label="项目进度趋势" :data="values" :series="series" :domain="[0, 100]"
        :height="125" :show-legend="false" :show-data="false" :axes="false" :animate="false" />
    </section>
    <section class="task-card" aria-label="本周任务演示">
      <div class="task-heading"><strong>本周任务</strong><small>{{ completed.filter(Boolean).length }}/3 已完成</small></div>
      <SProgressBar label="任务进度" :value="completed.filter(Boolean).length" :max="3" size="sm" :show-value="false" />
      <div class="task-items">
        <SCheckbox v-for="(task, index) in tasks" :key="task" v-model="completed[index]">{{ task }}</SCheckbox>
      </div>
      <div class="task-setting"><span>进度提醒</span><SSwitch v-model="reminders" aria-label="进度提醒" /></div>
    </section>
  </div>
</template>

<style scoped>
.demo-composition { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); align-items: start; }
.dashboard-card, .task-card {
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 1.2rem;
  box-shadow: 0 15px 38px #1a302224, 0 4px 9px #1a302212;
}
.dashboard-card { grid-column: 1 / -2; grid-row: 1; padding: clamp(.8rem, 2vw, 1.18rem); }
.dashboard-header, .dashboard-pulse, .task-heading, .task-setting { display: flex; align-items: center; justify-content: space-between; gap: .55rem; }
.dashboard-header { justify-content: start; }
.dashboard-header > div:nth-child(2) { flex: 1; }
.dashboard-header strong, .dashboard-header small { display: block; }
.dashboard-header strong, .task-heading strong { font-size: .92rem; }
.dashboard-header small, .task-heading small { font-size: .75rem; color: var(--muted); }
.dashboard-icon { display: grid; place-items: center; background: var(--sage); color: var(--primary); width: 2.3rem; height: 2.3rem; border-radius: .7rem; }
.dashboard-icon svg { width: 1.2rem; height: 1.2rem; }
.dashboard-pulse { margin-block: .35rem .05rem; }
.dashboard-pulse > strong { letter-spacing: -.08em; font-size: clamp(2.6rem, 4.4vw, 3.75rem); font-weight: 740; line-height: 1.25; }
.dashboard-pulse > strong span { font-size: .58em; margin-left: .1em; color: var(--muted); }
.dashboard-period { display: flex; gap: .15rem; }
.task-card { grid-column: 5 / -1; grid-row: 2; position: relative; z-index: 1; margin-top: -1.1rem; padding: .85rem; }
.task-items { display: grid; gap: .35rem; margin-block: .65rem; }
.task-items :deep(.sy-choice__label) { font-size: .82rem; }
.task-setting { border-top: 1px solid var(--line); padding-top: .55rem; font-size: .79rem; }
.task-heading { margin-bottom: .35rem; }
@media (max-width: 500px) {
  .dashboard-card { grid-column: 1 / -1; }
  .task-card { grid-column: 3 / -1; }
}
</style>
