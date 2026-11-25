<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Banner} from '@syntrofic/core';

export default defineComponent({
  name: "BannerFloating",
  setup() {
    return () => (h(Banner, {
        status: "info",
        title: "You have unsaved changes",
        description: "A raised banner reads as an overlay floating above the page.",
        elevation: "med"
    }));
  },
});
</script>
