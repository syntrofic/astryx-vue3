<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Banner, Stack} from '@syntrofic/core';

export default defineComponent({
  name: "BannerShowcase",
  setup() {
    return () => (h(Stack, { direction: "vertical", gap: 3, style: { maxWidth: "800px" } }, { default: () => [
            h(Banner, { status: "info", title: "A new software update is available." }),
            h(Banner, { status: "success", title: "Your changes have been saved." }),
            h(Banner, { status: "warning", title: "Your trial expires in 3 days.", description: "Upgrade to keep access to all features." }),
            h(Banner, { status: "error", title: "Payment failed.", description: "Update your billing information to continue." })
        ] }));
  },
});
</script>
