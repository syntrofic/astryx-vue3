<script setup lang="ts">
import { computed, ref, useId, useTemplateRef } from 'vue'
import SFocusGroup from './SFocusGroup.vue'
import SMotionText from './SMotionText.vue'
import type { ButtonSize, ToggleItem } from '../types'

export interface StepperItem extends ToggleItem {
  description?: string
  progress?: number
}
export type StepperStatus = 'current' | 'complete' | 'pending'
export interface StepperSlotProps {
  step: StepperItem
  index: number
  status: StepperStatus
  reachable: boolean
}

const props = withDefaults(defineProps<{
  label: string
  steps: readonly StepperItem[]
  defaultValue?: string
  completed?: readonly string[]
  maxReachable?: string
  interactive?: boolean
  disabled?: boolean
  size?: ButtonSize
  orientation?: 'horizontal' | 'vertical'
  direction?: 'ltr' | 'rtl'
  marker?: 'number' | 'bullet'
  statusLabels?: Partial<Record<StepperStatus | 'unreachable', string>>
}>(), { size: 'md', orientation: 'horizontal', marker: 'number' })
defineSlots<{
  indicator(props: StepperSlotProps): unknown
  title(props: StepperSlotProps): unknown
  description(props: StepperSlotProps): unknown
  connector(props: StepperSlotProps & { progress: number }): unknown
}>()
const model = defineModel<string>()
const emit = defineEmits<{ change: [value: string] }>()
const list = useTemplateRef<HTMLOListElement>('list')
const focused = ref<string>()
const uid = useId()
const currentIndex = computed(() => {
  const value = model.value ?? props.defaultValue
  const index = props.steps.findIndex(step => step.value === value)
  return index < 0 ? props.steps.findIndex(step => !step.disabled) : index
})
const maxIndex = computed(() => {
  if (props.maxReachable === undefined) return props.steps.length - 1
  return Math.max(currentIndex.value, props.steps.findIndex(step => step.value === props.maxReachable))
})
const completedSteps = computed(() => props.completed ? new Set(props.completed) : undefined)
const steps = computed(() => props.steps.map((step, index) => {
  const complete = completedSteps.value?.has(step.value) ?? index < currentIndex.value
  const status: StepperStatus = index === currentIndex.value ? 'current' : complete ? 'complete' : 'pending'
  const reachable = !props.disabled && !step.disabled && index <= maxIndex.value
  const progress = step.progress !== undefined && Number.isFinite(step.progress)
    ? Math.max(0, Math.min(1, step.progress))
    : complete ? 1 : 0
  return { step, index, status, reachable, progress }
}))
const tabbable = computed(() => [
  steps.value.find(item => item.reachable && item.step.value === focused.value),
  steps.value.find(item => item.reachable && item.status === 'current'),
  steps.value.find(item => item.reachable),
].find(Boolean)?.step.value)
const labels = computed(() => ({ current: 'Current step', complete: 'Completed', pending: 'Upcoming', unreachable: 'Unavailable', ...props.statusLabels }))

function select(event: MouseEvent, item: StepperSlotProps) {
  if (!props.interactive || !item.reachable) return
  const button = event.currentTarget as HTMLButtonElement
  if (event.detail > 0 && button.ownerDocument.activeElement !== button) button.focus({ preventScroll: true })
  if (item.status === 'current') return
  model.value = item.step.value
  emit('change', item.step.value)
}
function navigate(event: KeyboardEvent) {
  if (!props.interactive || event.altKey || event.ctrlKey || event.metaKey) return
  const buttons = [...list.value?.querySelectorAll<HTMLButtonElement>('button[data-sy-step]:not(:disabled)') ?? []]
  const index = buttons.indexOf(event.target as HTMLButtonElement)
  if (index < 0) return
  const horizontal = props.orientation === 'horizontal'
  const rtl = list.value && getComputedStyle(list.value).direction === 'rtl'
  const previous = horizontal ? rtl ? 'ArrowRight' : 'ArrowLeft' : 'ArrowUp'
  const next = horizontal ? rtl ? 'ArrowLeft' : 'ArrowRight' : 'ArrowDown'
  const destination = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
    : event.key === previous ? Math.max(0, index - 1) : event.key === next ? Math.min(buttons.length - 1, index + 1) : -1
  if (destination < 0) return
  event.preventDefault()
  buttons[destination]?.focus()
}
</script>

<template>
  <SFocusGroup class="sy-stepper" :data-size="size" :data-orientation="orientation" :data-marker="marker" :dir="direction">
    <ol ref="list" class="sy-stepper__list" role="list" :aria-label="label"
      :style="{ '--sy-step-count': Math.max(1, steps.length) }" @keydown="navigate" @focusout="!list?.contains($event.relatedTarget as Node) && (focused = undefined)">
      <li v-for="item in steps" :key="item.step.value" class="sy-stepper__step" :data-status="item.status"
        :data-unreachable="!item.reachable || undefined">
        <component :is="interactive ? 'button' : 'div'" class="sy-stepper__control" :type="interactive ? 'button' : undefined"
          :disabled="interactive && !item.reachable || undefined" :tabindex="interactive ? (tabbable === item.step.value ? 0 : -1) : undefined"
          :data-sy-step="interactive || undefined" :data-sy-focus-target="interactive || undefined"
          :aria-current="item.status === 'current' ? 'step' : undefined"
          :aria-labelledby="interactive ? uid + '-step-' + item.index : undefined"
          :aria-describedby="interactive ? uid + '-details-' + item.index : undefined"
          @focus="focused = item.step.value" @click="select($event, item)">
          <span class="sy-stepper__marker" :data-custom="Boolean($slots.indicator) || undefined" aria-hidden="true">
            <slot name="indicator" v-bind="item">
              <SMotionText v-if="marker === 'number'" :value="item.status === 'complete' ? '✓' : String(item.index + 1)" />
            </slot>
          </span>
          <span class="sy-stepper__text">
            <span class="sy-stepper__title" :id="uid + '-step-' + item.index"><slot name="title" v-bind="item">{{ item.step.label }}</slot></span>
            <span :id="uid + '-details-' + item.index">
              <span v-if="item.step.description || $slots.description" class="sy-stepper__description"><slot name="description" v-bind="item">{{ item.step.description }}</slot></span>
              <span class="sy-visually-hidden">{{ labels[item.status] }}{{ item.reachable ? '' : ' · ' + labels.unreachable }}</span>
            </span>
          </span>
        </component>
        <span v-if="item.index + 1 < steps.length" class="sy-stepper__connector" aria-hidden="true"
          :style="{ '--sy-step-progress': item.progress }">
          <slot name="connector" v-bind="item"><span /></slot>
        </span>
      </li>
    </ol>
  </SFocusGroup>
</template>
