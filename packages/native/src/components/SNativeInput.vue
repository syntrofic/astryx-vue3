<script setup lang="ts">
import type { EventData, TextField } from '@nativescript/core'
import { computed, inject, onBeforeUnmount, ref, useTemplateRef } from 'nativescript-vue'
import { useNativeUI } from '../context'
import { nativeFocusGroup } from '../focus'
import type { NativeInputOptions } from '../form'

const props = defineProps<NativeInputOptions>()
const value = defineModel<string>({ default: '' })
const emit = defineEmits<{ focus: []; blur: []; submit: [value: string] }>()
const input = useTemplateRef<{ nativeView: TextField }>('input')
const focused = ref(false)
const group = inject(nativeFocusGroup, undefined)
const { theme, fontFamily, direction } = useNativeUI()
const border = computed(() => props.invalid ? theme.value.colors.danger
  : focused.value && !group ? theme.value.colors.focus : theme.value.colors.borderStrong)

function edit(event: EventData) {
  const next = (event.object as TextField).text
  if (next !== value.value) value.value = next
}

function updateFocus(active: boolean) {
  focused.value = active
  const view = input.value?.nativeView
  if (active) {
    if (view) group?.focus(view)
    emit('focus')
  } else {
    if (view) group?.blur(view)
    emit('blur')
  }
}

onBeforeUnmount(() => {
  const view = input.value?.nativeView
  if (view) group?.blur(view)
})

defineExpose({
  focus: () => input.value?.nativeView.focus() ?? false,
  dismissKeyboard: () => input.value?.nativeView.dismissSoftInput(),
})
</script>

<template>
  <TextField
    ref="input"
    :text="value"
    :hint="placeholder"
    :accessibilityLabel="label ?? placeholder"
    :accessibilityHint="hint"
    :isEnabled="!disabled"
    :editable="!readonly"
    :secure="secure"
    :keyboardType="keyboardType"
    :returnKeyType="returnKeyType"
    :autocapitalizationType="autocapitalizationType"
    :autofillType="autofillType"
    :autocorrect="autocorrect"
    :maxLength="maxLength"
    :fontFamily="fontFamily"
    :iosAccessibilityAdjustsFontSize="true"
    :textAlignment="direction === 'rtl' ? 'right' : 'left'"
    :fontSize="15"
    :color="theme.colors.text"
    :backgroundColor="theme.colors.surface"
    :placeholderColor="theme.colors.textMuted"
    :borderColor="border"
    :borderRadius="theme.geometry.radiusMd"
    :borderWidth="1"
    :minHeight="44"
    :opacity="disabled ? 0.55 : 1"
    :padding="theme.geometry.space3"
    androidElevation="0"
    @textChange="edit"
    @focus="updateFocus(true)"
    @blur="updateFocus(false)"
    @returnPress="emit('submit', value)"
  />
</template>
