<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Button, Toast, VStack, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "ToastTypes",
  setup() {
    const toast = useToast();
    return () => (h(VStack, { gap: 3 }, { default: () => [
            h(Toast, {
                type: "info",
                body: "Changes saved successfully.",
                endContent: h(Button, {
                    label: "Show toast",
                    variant: "ghost",
                    size: "sm",
                    onClick: () => toast({ body: 'Changes saved successfully.', type: 'info' })
                }),
                isAutoHide: false,
                autoHideDuration: 5000,
                isExiting: false,
                onDismiss: () => { }
            }),
            h(Toast, {
                type: "error",
                body: "Failed to save changes.",
                endContent: h(Button, {
                    label: "Show toast",
                    variant: "ghost",
                    size: "sm",
                    onClick: () => toast({ body: 'Failed to save changes.', type: 'error' })
                }),
                isAutoHide: false,
                autoHideDuration: 5000,
                isExiting: false,
                onDismiss: () => { }
            })
        ] }));
  },
});
</script>
