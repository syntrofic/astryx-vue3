<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Icon} from '@syntrofic/core';

export default defineComponent({
  name: "IconShowcase",
  setup() {
    return () => h(Icon, { icon: "search", color: "primary", size: "md" });
  },
});
</script>
