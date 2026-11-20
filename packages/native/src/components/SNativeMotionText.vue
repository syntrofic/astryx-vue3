<script setup lang="ts">
import { AccessibilityLiveRegion, AccessibilityRole } from '@nativescript/core'
import { computed } from 'nativescript-vue'
import { useNativeUI } from '../context'
import SNativeMotionGlyph from './SNativeMotionGlyph.vue'

const props = withDefaults(defineProps<{
  value: string
  reserve?: number
  size?: number
  color?: string
  announce?: boolean
}>(), { reserve: 0, size: 15 })
const { theme, direction } = useNativeUI()
const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : undefined
const digit = /^\p{Decimal_Number}$/u
const joining = /^[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Mandaic}]/u
const ink = computed(() => props.color ?? theme.value.colors.text)

const runs = computed(() => {
  const graphemes = segmenter ? Array.from(segmenter.segment(props.value), part => part.segment) : Array.from(props.value)
  const result: { id: number; parts: string[]; numeric: boolean }[] = []
  const count = Number.isSafeInteger(props.reserve) ? Math.max(0, props.reserve - graphemes.length) : 0
  const placeholders = Array.from({ length: count }, () => ' ')
  let previousJoins = false
  for (const [id, part] of [...placeholders, ...graphemes].entries()) {
    const numeric = digit.test(part) || id < placeholders.length
    const previous = result.at(-1)
    const joins = joining.test(part) && /\p{Letter}/u.test(part)
    if (numeric && previous?.numeric) previous.parts.push(part)
    else if (joins && previousJoins && previous) previous.parts[0] += part
    else result.push({ id, parts: [part], numeric })
    previousJoins = joins
  }
  return direction.value === 'rtl' ? result.reverse() : result
})
</script>

<template>
  <StackLayout
    orientation="horizontal"
    :horizontalAlignment="direction === 'rtl' ? 'right' : 'left'"
    :accessible="true"
    :accessibilityLabel="value"
    :accessibilityRole="AccessibilityRole.StaticText"
    :accessibilityLiveRegion="announce ? AccessibilityLiveRegion.Polite : AccessibilityLiveRegion.None"
  >
    <StackLayout v-for="run in runs" :key="run.id" orientation="horizontal" :accessibilityHidden="true">
      <SNativeMotionGlyph
        v-for="(character, index) in run.parts"
        :key="index"
        :text="character"
        :numeric="run.numeric"
        :size="size"
        :color="ink"
      />
    </StackLayout>
  </StackLayout>
</template>
