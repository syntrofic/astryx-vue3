<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Button, HStack, Toast, VStack, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "ToastDeduplication",
  setup() {
    const toast = useToast();
    return () => (h(VStack, { gap: 3 }, { default: () => [
            h(Toast, {
                type: "info",
                body: "You are offline",
                isAutoHide: false,
                autoHideDuration: 5000,
                isExiting: false,
                onDismiss: () => { }
            }),
            h(HStack, { gap: 3, vAlign: "center" }, { default: () => [
                    h(Button, {
                        label: "Offline (ignore)",
                        variant: "secondary",
                        size: "sm",
                        onClick: () => toast({
                            body: 'You are offline',
                            uniqueID: 'offline',
                            collisionBehavior: 'ignore',
                            isAutoHide: false,
                        })
                    }),
                    h(Button, {
                        label: "Progress (overwrite)",
                        variant: "secondary",
                        size: "sm",
                        onClick: () => toast({
                            body: `Uploading… ${Math.floor(Math.random() * 100)}%`,
                            uniqueID: 'upload-progress',
                            collisionBehavior: 'overwrite',
                            isAutoHide: false,
                        })
                    })
                ] })
        ] }));
  },
});
</script>
