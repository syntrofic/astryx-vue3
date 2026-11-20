<script setup lang="ts">
import { computed, provide } from 'vue'
import { disclosureGroup } from '../internal/disclosure'

const props = defineProps<{ label: string; multiple?: boolean; disabled?: boolean }>()
const selected = defineModel<readonly string[]>({ default: () => [] })
const opened = computed(() => new Set(props.multiple ? selected.value : selected.value.slice(0, 1)))
function setOpen(value: string, open: boolean) {
  if (open && !props.multiple) {
    selected.value = [value]
    return
  }
  const next = new Set(opened.value)
  if (open) next.add(value)
  else next.delete(value)
  selected.value = [...next]
}

provide(disclosureGroup, {
  isOpen: value => opened.value.has(value),
  isDisabled: () => Boolean(props.disabled),
  setOpen,
})

function navigate(event: KeyboardEvent) {
  const root = event.currentTarget as HTMLElement
  if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('button[data-sy-disclosure-trigger]:not(:disabled)')]
    .filter(button => button.closest('.sy-disclosure-group') === root)
  const index = buttons.findIndex(button => button === event.target)
  if (index < 0) return
  event.preventDefault()
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 :
    (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length
  buttons[next]?.focus()
}
</script>

<template>
  <div class="sy-disclosure-group" role="group" :aria-label="label" @keydown="navigate"><slot /></div>
</template>
