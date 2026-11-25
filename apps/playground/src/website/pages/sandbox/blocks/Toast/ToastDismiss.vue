<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Button, HStack, Toast, VStack, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "ToastDismiss",
  setup() {
    const toast = useToast();
    const dismissRef = ref<(() => void) | null>(null);
    return () => (h(VStack, { gap: 3 }, { default: () => [
            h(Toast, {
                type: "info",
                body: "Uploading file\u2026",
                isAutoHide: false,
                autoHideDuration: 5000,
                isExiting: false,
                onDismiss: () => { }
            }),
            h(HStack, { gap: 3, vAlign: "center" }, { default: () => [
                    h(Button, {
                        label: "Show toast",
                        variant: "secondary",
                        size: "sm",
                        onClick: () => {
                            dismissRef.value = toast({
                                body: 'Uploading file…',
                                isAutoHide: false,
                            });
                        }
                    }),
                    h(Button, {
                        label: "Dismiss via code",
                        variant: "ghost",
                        size: "sm",
                        onClick: () => {
                            dismissRef.value?.();
                            dismissRef.value = null;
                        }
                    })
                ] })
        ] }));
  },
});
</script>
