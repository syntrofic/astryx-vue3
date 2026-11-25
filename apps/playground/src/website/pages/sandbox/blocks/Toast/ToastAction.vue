<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Button, Link, Toast, VStack, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "ToastAction",
  setup() {
    const toast = useToast();
    return () => (h(VStack, { gap: 3 }, { default: () => [
            h(Toast, {
                type: "info",
                body: "Item deleted",
                endContent: h(Button, {
                    label: "Undo",
                    variant: "secondary",
                    size: "sm",
                    onClick: () => toast({ body: 'Undo successful', type: 'info' })
                }),
                isAutoHide: false,
                autoHideDuration: 5000,
                isExiting: false,
                onDismiss: () => { }
            }),
            h(Toast, {
                type: "info",
                body: "Your report is ready.",
                endContent: h(Link, { href: "#", hasUnderline: true }, { default: () => ["View report"] }),
                isAutoHide: false,
                autoHideDuration: 5000,
                isExiting: false,
                onDismiss: () => { }
            })
        ] }));
  },
});
</script>
