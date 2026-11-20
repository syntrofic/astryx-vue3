<script setup lang="ts">
import type { Label } from '@nativescript/core'
import { useTemplateRef, watch } from 'nativescript-vue'
import { useNativeUI } from '../context'
import { useNativeMotion } from '../motion'

const props = defineProps<{ text: string; size: number; color: string; numeric: boolean }>()
const { fontFamily } = useNativeUI()
const runMotion = useNativeMotion()
const active = useTemplateRef<{ nativeView: Label }>('active')
const outgoing = useTemplateRef<{ nativeView: Label }>('outgoing')
const initial = props.text

watch(() => props.text, text => {
  runMotion(() => {
    const next = active.value?.nativeView
    const previous = outgoing.value?.nativeView
    if (!next || !previous || next.text === text) return []
    const step = Math.max(next.getActualSize()?.height ?? 0, props.size * 1.4)
    previous.text = next.text
    previous.opacity = 1
    previous.translateY = 0
    next.text = text
    next.translateY = step
    return [
      { target: previous, translate: { x: 0, y: -step }, opacity: 0 },
      { target: next, translate: { x: 0, y: 0 } },
    ]
  }, 'replace')
}, { flush: 'post' })
</script>

<template>
  <GridLayout :clipToBounds="true" :minHeight="Math.ceil(size * 1.4)" :minWidth="numeric ? Math.ceil(size * 0.75) : 0">
    <Label
      ref="outgoing"
      :fontSize="size"
      :fontFamily="numeric ? 'monospace' : fontFamily"
      :iosAccessibilityAdjustsFontSize="true"
      :color="color"
      :opacity="0"
      verticalAlignment="middle"
      horizontalAlignment="center"
      :accessibilityHidden="true"
    />
    <Label
      ref="active"
      :text="initial"
      :fontSize="size"
      :fontFamily="numeric ? 'monospace' : fontFamily"
      :iosAccessibilityAdjustsFontSize="true"
      :color="color"
      verticalAlignment="middle"
      horizontalAlignment="center"
      :accessibilityHidden="true"
    />
  </GridLayout>
</template>
