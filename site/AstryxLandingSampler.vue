<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
import { SBadge, SBrandTheme, SButton, SCheckbox, SIconButton, SInput, SRadio, SSwitch, useTheme } from '../src'
import { createStandardBrandTheme } from '../src/platform/theme-workspace'
import { siteText as t } from './locale'

defineProps<{ kind: 'components' | 'cli' | 'themes' }>()
const Store = defineAsyncComponent(() => import('./StoreShowcaseTemplateDemo.vue'))
const butter = createStandardBrandTheme('butter')
const { mode } = useTheme()
</script>

<template>
  <div v-if="kind === 'components'" class="landing-component-sampler" inert>
    <div class="landing-component-sampler__controls">
      <SBadge label="Badge" tone="orange" />
      <SBadge label="Badge" tone="blue" />
      <SRadio label="Sample option" hide-label />
      <SCheckbox label="Sample checkbox" :model-value="true" hide-label />
      <SSwitch label="Sample switch" :model-value="true" hide-label />
    </div>
    <div class="landing-component-sampler__buttons">
      <SButton width="fill" variant="secondary" :label="t('次要', 'Secondary')" />
      <SButton width="fill" variant="primary" :label="t('主要', 'Primary')" />
    </div>
    <SInput label="Search components" hide-label :placeholder="t('搜索…', 'Search...')" start-icon="search" clearable />
  </div>
  <div v-else-if="kind === 'cli'" class="landing-cli-sampler" inert>
    <p>{{ t('今天需要我帮你做什么？', 'How can i help you today?') }}</p>
    <div>
      <span>{{ t('能帮我创建一个表格页面吗', 'Can you create me a table page') }}</span>
      <SIconButton label="Send message" icon="send" />
    </div>
  </div>
  <div v-else class="landing-theme-sampler" inert>
    <div class="landing-theme-sampler__row">
      <div class="landing-theme-sampler__frame"><div class="landing-theme-sampler__store"><Store :theme="butter" :mode="mode" /></div></div>
      <SBrandTheme :theme="butter" :mode="mode"><div class="landing-theme-sampler__rail"><i></i><i></i><i></i><span>Aa</span></div></SBrandTheme>
    </div>
  </div>
</template>
