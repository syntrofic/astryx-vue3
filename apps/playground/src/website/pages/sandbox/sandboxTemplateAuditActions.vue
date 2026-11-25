<script setup lang="ts">
import {ref} from 'vue';
import {MoreMenu, useClipboardCopy, useToast} from '@syntrofic/core';
import {auditPrompt, type AuditRow} from './sandboxTemplateAuditRows';
const props = defineProps<{row: AuditRow}>();
const emit = defineEmits<{view: [row: AuditRow, trigger: HTMLElement | null]}>();
const container = ref<HTMLElement | null>(null);
const {copy} = useClipboardCopy();
const toast = useToast();
async function copyPrompt() {
  const copied = await copy(auditPrompt(props.row));
  toast(copied ? {body: 'Audit prompt copied', uniqueID: 'template-audit-prompt-copied'}
    : {body: 'Could not copy the audit prompt', type: 'error', uniqueID: 'template-audit-prompt-copy-error'});
}
</script>

<template>
  <span ref="container">
    <MoreMenu size="sm" :label="'Actions for ' + row.name" data-testid="template-audit-row-actions"
      :items="[{label: 'Copy audit prompt', onClick: copyPrompt}, ...(row.audit ? [{
        label: 'View audit',
        onClick: () => emit('view', row, container?.querySelector('button') ?? null),
      }] : [])]" />
  </span>
</template>
