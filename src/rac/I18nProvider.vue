<script setup lang="ts">
import { computed, provide } from 'vue'
import { ConfigProvider } from 'reka-ui'
import { isRTL, localeContext, readLocalization, type Direction } from './locale'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  locale?: string
  dir?: Direction
  as?: 'div' | 'section' | 'span' | 'main'
}>(), { as: 'div' })
const locale = computed(() => props.locale ?? readLocalization()?.locale ?? 'en')
const direction = computed(() => props.dir ?? (isRTL(locale.value) ? 'rtl' : 'ltr'))
provide(localeContext, { locale, direction })
</script>

<template>
  <ConfigProvider :locale="locale" :dir="direction">
    <component :is="as" v-bind="$attrs" :lang="locale" :dir="direction"><slot /></component>
  </ConfigProvider>
</template>
