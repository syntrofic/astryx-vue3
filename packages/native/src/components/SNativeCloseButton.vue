<script setup lang="ts">
import { useTemplateRef } from 'nativescript-vue'
import { useNativeUI } from '../context'
import SNativePressableFeedback from './SNativePressableFeedback.vue'

withDefaults(defineProps<{ label?: string; disabled?: boolean }>(), { label: 'Close' })
const emit = defineEmits<{ tap: [] }>()
const { theme } = useNativeUI()
const control = useTemplateRef<InstanceType<typeof SNativePressableFeedback>>('control')
defineExpose({ focus: () => control.value?.focus() ?? false })
</script>

<template>
  <SNativePressableFeedback
    ref="control"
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
