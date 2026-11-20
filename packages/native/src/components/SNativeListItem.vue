<script setup lang="ts">
import { AccessibilityState } from '@nativescript/core'
import { computed } from 'nativescript-vue'
import { useNativeUI } from '../context'
import SNativeDescription from './SNativeDescription.vue'
import SNativePressableFeedback from './SNativePressableFeedback.vue'
import SNativeText from './SNativeText.vue'

const props = defineProps<{
  label: string
  description?: string
  meta?: string
  interactive?: boolean
  selected?: boolean
  disabled?: boolean
}>()
const emit = defineEmits<{ activate: [] }>()
const { theme, direction } = useNativeUI()
const rtl = computed(() => direction.value === 'rtl')
const chrome = computed(() => props.interactive ? {
  label: props.label,
  accessibilityHint: [props.description, props.meta].filter(Boolean).join(' ') || undefined,
  accessibilityState: props.selected ? AccessibilityState.Selected : undefined,
  disabled: props.disabled,
  fill: props.selected ? theme.value.colors.accentSoft : 'transparent',
  pressFill: props.selected ? theme.value.colors.accentSoft : theme.value.colors.surfaceMuted,
  paddingInline: theme.value.geometry.space2,
  onTap: () => emit('activate'),
} : {
  padding: theme.value.geometry.space2,
  minHeight: 44,
  opacity: props.disabled ? 0.55 : 1,
})
</script>

<template>
  <GridLayout :columns="$slots.suffix ? rtl ? 'auto,*' : '*,auto' : '*'" direction="ltr">
    <component
      :is="interactive ? SNativePressableFeedback : 'GridLayout'"
      :col="$slots.suffix && rtl ? 1 : 0"
      v-bind="chrome"
    >
      <GridLayout columns="auto,*,auto" direction="ltr">
        <StackLayout
          v-if="$slots.prefix"
          :col="rtl ? 2 : 0"
          :marginLeft="rtl ? theme.geometry.space2 : 0"
          :marginRight="rtl ? 0 : theme.geometry.space2"
          verticalAlignment="middle"
        ><slot name="prefix" /></StackLayout>
        <StackLayout col="1" verticalAlignment="middle">
          <slot>
            <SNativeText :text="label" :tone="selected ? 'accent' : 'default'" emphasized />
            <SNativeDescription v-if="description" :text="description" marginTop="2" />
          </slot>
        </StackLayout>
        <SNativeDescription
          v-if="meta"
          :col="rtl ? 0 : 2"
          :text="meta"
          :marginLeft="rtl ? 0 : theme.geometry.space2"
          :marginRight="rtl ? theme.geometry.space2 : 0"
          verticalAlignment="middle"
        />
      </GridLayout>
    </component>
    <StackLayout
      v-if="$slots.suffix"
      :col="rtl ? 0 : 1"
      orientation="horizontal"
      verticalAlignment="middle"
      :isUserInteractionEnabled="!disabled"
    ><slot name="suffix" :disabled="disabled" /></StackLayout>
  </GridLayout>
</template>
