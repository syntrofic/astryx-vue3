<script setup lang="ts">
import { computed } from 'nativescript-vue'
import { useNativeUI } from '../context'
import SNativeText from './SNativeText.vue'

const props = withDefaults(defineProps<{ text: string; level?: 1 | 2 | 3 | 4 | 5 | 6; type?: 'display-1' | 'display-2' | 'display-3'; tone?: 'default' | 'muted' | 'accent' | 'success' | 'warning' | 'danger'; wrap?: boolean }>(),
  { level: 2, wrap: true })
const headingSizes = { 1: 24, 2: 20, 3: 17, 4: 14, 5: 12, 6: 10 }
const { theme } = useNativeUI()
const size = computed(() => props.type ? theme.value.displaySizes[props.type] : headingSizes[props.level])
</script>

<template>
  <SNativeText :text="text" :size="size" :tone="tone" :wrap="wrap" :display="Boolean(type)" heading />
</template>
