<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Heading, Text, VStack} from '@syntrofic/core';

export default defineComponent({
  name: "VStackBasic",
  setup() {
    return () => (h(VStack, { gap: 3 }, { default: () => [
            h(Heading, { level: 5 }, { default: () => ["Weekly Report"] }),
            h(Text, { type: "body", color: "secondary" }, { default: () => ["VStack arranges its children in a vertical column."] }),
            h(Text, { type: "body", color: "secondary" }, { default: () => ["The gap prop controls the spacing between each item."] })
        ] }));
  },
});
</script>
