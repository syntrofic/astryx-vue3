<script setup lang="ts">
import type { TextField } from '@nativescript/core'
import { useTemplateRef } from 'nativescript-vue'
import { useNativeEditable } from '../editable'
import type { NativeInputOptions } from '../form'

const props = defineProps<NativeInputOptions>()
const value = defineModel<string>({ default: '' })
const emit = defineEmits<{ focus: []; blur: []; submit: [value: string] }>()
const input = useTemplateRef<{ nativeView: TextField }>('input')
const { appearance, disabled: inactive, readonly: readOnly, edit, updateFocus, focus, dismissKeyboard } = useNativeEditable(
  props, () => input.value?.nativeView, () => value.value, text => { value.value = text },
  active => active ? emit('focus') : emit('blur'),
)

defineExpose({ focus, dismissKeyboard })
</script>

<template>
  <TextField
    ref="input"
    :text="value"
    :hint="placeholder"
    :accessibilityLabel="label ?? placeholder"
    :accessibilityHint="hint"
    :accessibilityRole="accessibilityRole"
    :isEnabled="!inactive"
    :editable="!readOnly"
    :secure="secure"
    :secureWithoutAutofill="secureWithoutAutofill"
    :keyboardType="keyboardType"
    :returnKeyType="returnKeyType"
    :autocapitalizationType="autocapitalizationType"
    :autofillType="autofillType"
    :autocorrect="autocorrect"
    :maxLength="maxLength"
    v-bind="appearance"
    @textChange="edit"
    @focus="updateFocus(true)"
    @blur="updateFocus(false)"
    @returnPress="!inactive && emit('submit', value)"
  />
</template>
