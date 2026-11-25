<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Banner, Stack} from '@syntrofic/core';

export default defineComponent({
  name: "BannerDismissable",
  setup() {
    return () => (h(Stack, { direction: "vertical", gap: 3 }, { default: () => [
            h(Banner, {
                status: "success",
                title: "Deployment complete",
                description: "Version 3.2.0 is now live in production.",
                isDismissable: true
            }),
            h(Banner, {
                status: "warning",
                title: "Scheduled maintenance tonight",
                description: "The system will be briefly unavailable from 2:00\u20133:00 AM.",
                isDismissable: true
            }),
            h(Banner, {
                status: "info",
                title: "New feature available",
                description: "Try the new dashboard layout in Settings.",
                isDismissable: true
            })
        ] }));
  },
});
</script>
