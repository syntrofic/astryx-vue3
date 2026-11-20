<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { NumberFieldDecrement, NumberFieldIncrement, NumberFieldInput, NumberFieldRoot } from 'reka-ui'
import { useTextControl, type TextControlProps } from '../internal/field'
import { onFormReset } from '../internal/form-reset'
import SLabel from './SLabel.vue'
import SDescription from './SDescription.vue'
import SFieldError from './SFieldError.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<TextControlProps & {
  name?: string
  min?: number
  max?: number
  step?: number
  startingValue?: number
  stepSnapping?: boolean
  allowInvalid?: boolean
  readonly?: boolean
  locale?: string
  formatOptions?: Intl.NumberFormatOptions
  allowWheel?: boolean
  focusOnChange?: boolean
  decreaseLabel?: string
  increaseLabel?: string
  hideControls?: boolean
}>(), { decreaseLabel: 'Decrease', increaseLabel: 'Increase', stepSnapping: true, focusOnChange: true })

const value = defineModel<number>()
const initial = value.value
const root = useTemplateRef<HTMLDivElement>('field')
const { id, hintId, errorId, disabled, required, invalid, controlAttrs } = useTextControl(props, 'sy-number')
const control = () => root.value?.querySelector<HTMLInputElement>('[role="spinbutton"]') ?? null
onFormReset(control, () => { value.value = initial })
</script>

<template>
  <div ref="field" class="sy-field" :data-invalid="invalid">
    <SLabel v-if="label" :for="id">{{ label }}</SLabel>
    <NumberFieldRoot
      :id="id"
      v-model="value"
      class="sy-stepped-field"
      :name="name"
      :min="min"
      :max="max"
      :step="step"
      :starting-value="startingValue"
      :step-snapping="stepSnapping"
      :allow-invalid="allowInvalid"
      :disabled="disabled"
      :readonly="readonly"
      :required="required"
      :locale="locale"
      :format-options="formatOptions"
      :disable-wheel-change="!allowWheel"
      :focus-on-change="focusOnChange"
      v-slot="{ textValue }"
    >
      <NumberFieldDecrement v-if="!hideControls" class="sy-field-action" :aria-label="decreaseLabel">
        <slot name="decrement">−</slot>
      </NumberFieldDecrement>
      <NumberFieldInput
        v-bind="controlAttrs()"
        class="sy-stepped-field__value"
        :aria-required="required"
        data-sy-focus-target
      />
      <span v-if="$slots.display" class="sy-stepped-field__display" aria-hidden="true">
        <slot name="display" :text="textValue" :value="value" />
      </span>
      <NumberFieldIncrement v-if="!hideControls" class="sy-field-action" :aria-label="increaseLabel">
        <slot name="increment">+</slot>
      </NumberFieldIncrement>
    </NumberFieldRoot>
    <input
      v-if="required && !name"
      class="sy-visually-hidden"
      type="text"
      tabindex="-1"
      aria-hidden="true"
      :value="value ?? ''"
      :disabled="disabled"
      :readonly="readonly"
      required
      @focus="control()?.focus()"
    />
    <SDescription v-if="description" :id="hintId">{{ description }}</SDescription>
    <SFieldError v-if="error" :id="errorId">{{ error }}</SFieldError>
  </div>
</template>
