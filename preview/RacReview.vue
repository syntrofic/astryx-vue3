<script setup lang="ts">
import { ref } from 'vue'
import { SSwitch } from '../src'
import { I18nProvider } from '../src/rac'
import RacReviewContents from './RacReviewContents.vue'

const rtl = ref(false)
</script>

<template>
  <div class="review__stack">
    <SSwitch v-model="rtl">从右往左阅读</SSwitch>
    <I18nProvider :locale="rtl ? 'ar' : 'zh-CN'" style="inline-size: 100%">
      <RacReviewContents />
    </I18nProvider>
  </div>
</template>
