<script setup lang="ts">
import { AccessibilityRole } from '@nativescript/core'
import { computed } from 'nativescript-vue'
import { nativeTextStyle, useNativeUI } from '../context'

const props = withDefaults(defineProps<{
  text: string
  size?: 'caption' | 'body' | 'title' | 'headline' | number
  tone?: 'default' | 'muted' | 'accent' | 'success' | 'warning' | 'danger'
  emphasized?: boolean
  heading?: boolean
  display?: boolean
  wrap?: boolean
}>(), { size: 'body', tone: 'default', wrap: true })
const { theme, fontFamily, headingFontFamily, fontOverride, direction } = useNativeUI()
const selectedFontFamily = computed(() => props.display ? fontOverride.value ?? theme.value.fonts.display
  : props.heading ? headingFontFamily.value : fontFamily.value)
const sizes = { caption: 12, body: 14, title: 17, headline: 24 }
const textSize = computed(() => typeof props.size === 'number' ? props.size : sizes[props.size])
const color = computed(() => {
  const palette = theme.value.colors
  if (props.tone === 'default') return palette.text
  if (props.tone === 'muted') return palette.textMuted
  if (props.tone === 'accent') return palette.accentText
  return palette[props.tone]
})
</script>

<template>
  <Label
    :text="text"
    :fontSize="textSize"
    :style="nativeTextStyle(text, selectedFontFamily, emphasized || heading && !display ? '600' : '400')"
    :iosAccessibilityAdjustsFontSize="true"
    :color="color"
    :textWrap="wrap"
    :textAlignment="direction === 'rtl' ? 'right' : 'left'"
    :accessibilityRole="heading ? AccessibilityRole.Header : AccessibilityRole.StaticText"
  />
</template>
