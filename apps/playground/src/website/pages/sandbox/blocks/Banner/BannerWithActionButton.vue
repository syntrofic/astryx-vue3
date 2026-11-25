<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Banner, Button, Stack, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "BannerWithActionButton",
  setup() {
    const showToast = useToast();
    return () => (h(Stack, { direction: "vertical", gap: 3 }, { default: () => [
            h(Banner, {
                status: "info",
                title: "Your trial expires in 3 days",
                description: "Upgrade now to keep access to all features.",
                endContent: h(Button, {
                    label: "Upgrade",
                    variant: "secondary",
                    size: "sm",
                    href: "#"
                })
            }),
            h(Banner, {
                status: "warning",
                title: "API key expires soon",
                description: "Generate a new key before December 1 to avoid service interruption.",
                endContent: h(Button, {
                    label: "Renew key",
                    variant: "secondary",
                    size: "sm",
                    onClick: () => showToast({ body: 'Demo: a new API key would be generated here' })
                })
            }),
            h(Banner, {
                status: "error",
                title: "Payment failed",
                description: "We could not process your last payment.",
                endContent: h(Button, {
                    label: "Retry",
                    variant: "secondary",
                    size: "sm",
                    onClick: () => showToast({ body: 'Demo: the payment would be retried here' })
                })
            })
        ] }));
  },
});
</script>
