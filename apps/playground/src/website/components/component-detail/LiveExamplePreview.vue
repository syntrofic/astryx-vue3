<script setup lang="ts">
import {ref} from 'vue';
import {AlertDialog} from '@syntrofic/core/AlertDialog';

/**
 * Live Vue stand-in for upstream example/showcase HTML that was prerendered
 * at desktop width. Official docs remount the React example, so things like
 * AlertDialog's 640px available-width stack actually respond to the viewport.
 * Fall back to the captured HTML when no live recipe is registered.
 */
const props = defineProps<{
  registryItemPath?: string | null;
  html?: string | null;
}>();

const revokeLoading = ref(false);

async function runRevoke(): Promise<void> {
  revokeLoading.value = true;
  await new Promise(resolve => setTimeout(resolve, 2000));
  revokeLoading.value = false;
}
</script>

<template>
  <AlertDialog
    v-if="registryItemPath === 'showcases/alert-dialog/delete'"
    :is-open="true"
    :is-inline="true"
    title="Delete item?"
    description="This action cannot be undone. The item and all its data will be permanently removed."
    action-label="Delete"
    :on-open-change="() => {}"
    :on-action="() => {}" />
  <AlertDialog
    v-else-if="registryItemPath === 'examples/alert-dialog/loading'"
    :is-open="true"
    :is-inline="true"
    title="Revoke access?"
    description="This user will immediately lose access to all shared resources."
    action-label="Revoke"
    :is-action-loading="revokeLoading"
    :on-open-change="() => {}"
    :on-action="runRevoke" />
  <div v-else v-html="html ?? ''" />
</template>
