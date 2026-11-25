<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Button, Toast, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "ToastShowcase",
  setup() {
    const toast = useToast();
    return () => (h(Toast, {
        type: "info",
        body: "Document saved successfully",
        endContent: h(Button, {
            label: "Show toast",
            variant: "ghost",
            size: "sm",
            onClick: () => toast({ body: 'Document saved successfully' })
        }),
        isAutoHide: false,
        autoHideDuration: 5000,
        isExiting: false,
        onDismiss: () => { }
    }));
  },
});
</script>
