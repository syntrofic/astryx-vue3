<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Item, Stack, Text} from '@syntrofic/core';

export default defineComponent({
  name: "ItemBasicItem",
  setup() {
    return () => (h(Stack, { gap: 0 }, { default: () => [
            h(Item, { label: "Quarterly planning", description: "Agenda, notes, and action items", endContent: h(Text, { color: "secondary" }, { default: () => ["Today"] }) }),
            h(Item, { label: "Customer research", description: "Interview notes from the latest study", endContent: h(Text, { color: "secondary" }, { default: () => ["Yesterday"] }) }),
            h(Item, { label: "Launch checklist", description: "Remaining tasks before release", endContent: h(Text, { color: "secondary" }, { default: () => ["Fri"] }) })
        ] }));
  },
});
</script>
