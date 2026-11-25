<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Card, Collapsible, CollapsibleGroup, Stack, Text} from '@syntrofic/core';

/**
 * The whole point of the group: open one section and the others close
 * themselves. Nothing here tracks that — no state, no handlers — the group
 * owns which `value` is open and the children only declare their own.
 *
 * One Collapsible per Card, so each trigger keeps its own `large` type: it is
 * the heading of its surface, not a row in a list. Compare the FAQ block,
 * where the questions share a surface and step down to body-semibold.
 */
export default defineComponent({
  name: "CollapsibleGroupShowcase",
  setup() {
    return () => (h(CollapsibleGroup, { type: "single", defaultValue: "shipping" }, { default: () => [h(Stack, { gap: 2, width: "100%", maxWidth: 420 }, { default: () => [
                    h(Card, null, { default: () => [h(Collapsible, { trigger: "Shipping", value: "shipping" }, { default: () => [h(Text, { type: "body", color: "secondary" }, { default: () => ["Standard delivery takes 3\u20135 business days and is free over $50. Express is next business day if you order before 2pm."] })] })] }),
                    h(Card, null, { default: () => [h(Collapsible, { trigger: "Returns", value: "returns" }, { default: () => [h(Text, { type: "body", color: "secondary" }, { default: () => ["30 days from delivery, unused and in the original packaging. Return shipping is on us for anything that arrived damaged or was not what you ordered."] })] })] }),
                    h(Card, null, { default: () => [h(Collapsible, { trigger: "Payment", value: "payment" }, { default: () => [h(Text, { type: "body", color: "secondary" }, { default: () => ["All major cards, PayPal, and bank transfer. Cards are charged when the order ships, not when it is placed."] })] })] })
                ] })] }));
  },
});
</script>
