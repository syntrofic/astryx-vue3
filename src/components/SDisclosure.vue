<script setup lang="ts">
import { computed, inject } from 'vue'
import { CollapsibleContent, CollapsibleRoot, CollapsibleTrigger } from 'reka-ui'
import { disclosureGroup } from '../internal/disclosure'

const props = defineProps<{
  title?: string
  value?: string
  defaultOpen?: boolean
  disabled?: boolean
  keepMounted?: boolean
}>()
const model = defineModel<boolean>('open')
const group = inject(disclosureGroup, null)
const open = computed(() => group && props.value !== undefined
  ? group.isOpen(props.value) : model.value ?? props.defaultOpen ?? false)

function update(next: boolean) {
  if (group && props.value !== undefined) group.setOpen(props.value, next)
  else model.value = next
}
</script>

<template>
  <CollapsibleRoot
    class="sy-disclosure"
    :open="open"
    :disabled="disabled || group?.isDisabled()"
    :unmount-on-hide="!keepMounted"
    @update:open="update"
  >
    <CollapsibleTrigger class="sy-disclosure__trigger" data-sy-disclosure-trigger>
      <slot name="title">{{ title }}</slot>
      <span class="sy-disclosure__arrow" aria-hidden="true"></span>
    </CollapsibleTrigger>
    <CollapsibleContent class="sy-disclosure__content">
      <div class="sy-disclosure__body"><slot /></div>
    </CollapsibleContent>
  </CollapsibleRoot>
</template>
