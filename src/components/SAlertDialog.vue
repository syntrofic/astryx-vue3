<script setup lang="ts">
import SButton from './SButton.vue'
import SDialog from './SDialog.vue'

const props = withDefaults(defineProps<{
  title: string
  description?: string
  cancelLabel?: string
  confirmLabel?: string
  pending?: boolean
  closeOnConfirm?: boolean
}>(), { cancelLabel: 'Cancel', confirmLabel: 'Confirm', closeOnConfirm: true })

const open = defineModel<boolean>('open')
const emit = defineEmits<{ confirm: []; cancel: [] }>()
function cancel() {
  open.value = false
  emit('cancel')
}
function confirm() {
  if (props.pending) return
  emit('confirm')
  if (props.closeOnConfirm) open.value = false
}
</script>

<template>
  <SDialog v-model:open="open" role="alertdialog" :title="title" :description="description" :close-on-backdrop="false">
    <template v-if="$slots.default" #default><slot /></template>
    <template #footer>
      <SButton size="sm" variant="secondary" autofocus @click="cancel">{{ cancelLabel }}</SButton>
      <SButton size="sm" variant="danger" :loading="pending" @click="confirm">{{ confirmLabel }}</SButton>
    </template>
  </SDialog>
</template>
