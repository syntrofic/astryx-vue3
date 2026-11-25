<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Badge, Card, HStack, Text, VStack, VisuallyHidden} from '@syntrofic/core';

const items = [
    { name: 'astryx-core', status: 'Passing', variant: 'success' },
    { name: 'astryx-charts', status: 'Failing', variant: 'error' },
    { name: 'astryx-cli', status: 'Passing', variant: 'success' },
] as const;
export default defineComponent({
  name: "VisuallyHiddenStructuralHeading",
  setup() {
    return () => (h(VStack, { gap: 3, hAlign: "start" }, { default: () => [
            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["The layout makes this group obvious to sighted users. A hidden heading gives screen-reader users the same landmark to jump to."] }),
            h(VisuallyHidden, { as: "h2" }, { default: () => ["Build status"] }),
            h(VStack, { gap: 2 }, { default: () => [items.map(({ name, status, variant }) => (h(Card, { key: name, variant: "muted", padding: 3 }, { default: () => [h(HStack, { gap: 3, vAlign: "center" }, { default: () => [
                                    h(Text, { type: "body" }, { default: () => [name] }),
                                    h(Badge, { label: status, variant: variant })
                                ] })] })))] })
        ] }));
  },
});
</script>
