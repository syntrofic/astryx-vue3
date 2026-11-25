<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Center, Heading, Stack, Text} from '@syntrofic/core';

export default defineComponent({
  name: "CenterShowcase",
  setup() {
    return () => (h(Center, { axis: "both", width: "100%", height: 240 }, { default: () => [h(Stack, { direction: "vertical", gap: 2, hAlign: "center" }, { default: () => [
                    h(Heading, { level: 4 }, { default: () => ["Centered content"] }),
                    h(Text, { type: "body", color: "secondary" }, { default: () => ["Horizontally and vertically aligned."] })
                ] })] }));
  },
});
</script>
