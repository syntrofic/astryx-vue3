<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Banner, Button, Stack, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "BannerSectionVariant",
  setup() {
    const showToast = useToast();
    return () => (h(Stack, { direction: "vertical", gap: 3 }, { default: () => [
            h(Banner, {
                status: "warning",
                title: "Scheduled downtime",
                description: "All services will be unavailable on Sunday from 2:00\u20134:00 AM.",
                container: "section",
                isDismissable: true
            }),
            h(Banner, {
                status: "info",
                title: "Welcome to the new dashboard",
                description: "We have redesigned the layout based on your feedback.",
                container: "section",
                endContent: h(Button, {
                    label: "Take a tour",
                    variant: "secondary",
                    size: "sm",
                    onClick: () => showToast({ body: 'Demo: the dashboard tour would start here' })
                })
            })
        ] }));
  },
});
</script>
