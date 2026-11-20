<script setup lang="ts">
import { useNativeUI } from '../context'
import SNativePressableFeedback from './SNativePressableFeedback.vue'

withDefaults(defineProps<{ label?: string; disabled?: boolean }>(), { label: 'Close' })
const emit = defineEmits<{ tap: [] }>()
const { theme } = useNativeUI()
</script>

<template>
  <SNativePressableFeedback
    :label="label"
    :disabled="disabled"
    fill="transparent"
    :paddingInline="5"
    horizontalAlignment="left"
    @tap="emit('tap')"
  >
    <Label text="×" fontSize="24" :color="theme.colors.text" textAlignment="center" verticalAlignment="middle" />
  </SNativePressableFeedback>
</template>
