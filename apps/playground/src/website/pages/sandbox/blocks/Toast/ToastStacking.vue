<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Button, Toast, VStack, useToast} from '@syntrofic/core';

const MESSAGES = [
    { body: 'Changes saved.', type: 'info' as const },
    { body: 'Failed to upload file.', type: 'error' as const },
    { body: 'Message sent to Sarah Chen.', type: 'info' as const },
];
export default defineComponent({
  name: "ToastStacking",
  setup() {
    const toast = useToast();
    const countRef = ref(0);
    return () => (h(VStack, { gap: 3 }, { default: () => [
            MESSAGES.map(msg => (h(Toast, {
                key: msg.body,
                type: msg.type,
                body: msg.body,
                isAutoHide: false,
                autoHideDuration: 5000,
                isExiting: false,
                onDismiss: () => { }
            }))),
            h(Button, {
                label: "Show toast",
                variant: "secondary",
                size: "sm",
                onClick: () => {
                    const msg = MESSAGES[countRef.value % MESSAGES.length];
                    countRef.value++;
                    toast(msg);
                }
            })
        ] }));
  },
});
</script>
