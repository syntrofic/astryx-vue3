<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Badge, HStack} from '@syntrofic/core';

export default defineComponent({
  name: "HStackBasic",
  setup() {
    return () => (h(HStack, { gap: 2, vAlign: "center" }, { default: () => [
            h(Badge, { label: "React" }),
            h(Badge, { label: "TypeScript" }),
            h(Badge, { label: "Node.js" })
        ] }));
  },
});
</script>
