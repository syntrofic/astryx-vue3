<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, defineComponent, h, onBeforeUnmount, ref} from 'vue';
import {AlertDialog} from '@syntrofic/core/AlertDialog';
import {Button} from '@syntrofic/core/Button';
import {Dialog} from '@syntrofic/core/Dialog';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {ToastViewport, useToast, type ToastDismissFn} from '@syntrofic/core/Toast';

const props = defineProps<{caseId?: string}>();
const cases = ['alert-over-a-toast', 'dialog-closed-after-save', 'interruptions'];
const active = computed(() => cases.includes(props.caseId ?? '') ? props.caseId : cases[0]);
const interrupted = computed(() => active.value === 'interruptions');
const open = ref(false);
const undoCount = ref(0);
const toast = useToast();
let dismiss: ToastDismissFn | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
function after(next: boolean, ms: number): void {
  clearTimeout(timer);
  timer = setTimeout(() => { open.value = next; }, ms);
}
function act(): void {
  open.value = false;
  if (interrupted.value) {
    after(true, 50);
  } else {
    dismiss = toast({
      body: 'Item deleted.',
      uniqueID: 'alert-over-a-toast',
      isAutoHide: false,
      endContent: h(Button, {label: 'Undo', variant: 'secondary', onClick: () => { undoCount.value += 1; }}),
    });
  }
}
const SaveToastContent = defineComponent({
  emits: ['saved'],
  setup(_props, {emit}) {
    const modalToast = useToast();
    const pending = ref(false);
    let saveTimer: ReturnType<typeof setTimeout> | undefined;
    function save(): void {
      pending.value = true;
      modalToast({body: 'Saving the item.'});
      saveTimer = setTimeout(() => emit('saved'), 300);
    }
    onBeforeUnmount(() => clearTimeout(saveTimer));
    return () => h(VStack, {gap: 3}, () => [
      h(Text, () => 'Save shows a toast, then closes this dialog when the save is done.'),
      h(Button, {label: 'Save', isLoading: pending.value, onClick: save}),
    ]);
  },
});
onBeforeUnmount(() => {
  clearTimeout(timer);
  dismiss?.();
});
</script>

<template>
  <VStack :gap="4" :padding="4">
    <Heading :level="1">AlertDialog cases</Heading>
    <nav class="case-links" aria-label="AlertDialog cases">
      <a v-for="item in cases" :key="item" :href="`#/sandbox/pages/alert-dialog-cases?case=${item}`"
        :aria-current="item === active ? 'page' : undefined">{{ item }}</a>
    </nav>
    <ToastViewport v-if="active === 'dialog-closed-after-save'">
      <Button label="Open dialog" @click="open = true" />
      <Dialog :is-open="open" :on-open-change="value => open = value" aria-label="Edit item">
        <SaveToastContent v-if="open" @saved="open = false" />
      </Dialog>
    </ToastViewport>
    <template v-else>
      <HStack :gap="2" wrap="wrap">
        <Button v-if="interrupted" label="Open, then close while it enters" @click="open = true; after(false, 150)" />
        <Button label="Delete item" :variant="interrupted ? 'primary' : 'destructive'" @click="open = true" />
        <Text v-if="!interrupted">Undo taps: {{ undoCount }}</Text>
      </HStack>
      <AlertDialog :is-open="open" :on-open-change="value => open = value" title="Delete item?"
        :description="interrupted ? 'Reopen closes this alert, then opens it again while it fades out.' :
          'This action cannot be undone. The item and all its data will be permanently removed.'"
        :action-label="interrupted ? 'Reopen' : 'Delete'" :on-action="act" />
    </template>
    <Text v-for="row in 40" :key="row" color="secondary">Row {{ row }}</Text>
  </VStack>
</template>

<style scoped>
.case-links { display: flex; flex-wrap: wrap; gap: var(--spacing-2); }
.case-links a { text-decoration: underline; }
</style>
