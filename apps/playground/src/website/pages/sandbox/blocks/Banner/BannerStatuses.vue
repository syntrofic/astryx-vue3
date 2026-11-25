<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Banner, Stack} from '@syntrofic/core';

export default defineComponent({
  name: "BannerStatuses",
  setup() {
    return () => (h(Stack, { direction: "vertical", gap: 3 }, { default: () => [
            h(Banner, { status: "info", title: "A new software update is available", description: "Version 2.4.1 includes performance improvements and bug fixes." }),
            h(Banner, { status: "success", title: "Changes saved", description: "Your profile information has been updated successfully." }),
            h(Banner, { status: "warning", title: "Storage almost full", description: "You have used 90% of your available storage." }),
            h(Banner, { status: "error", title: "Build failed", description: "3 tests did not pass. Check the logs for details." })
        ] }));
  },
});
</script>
