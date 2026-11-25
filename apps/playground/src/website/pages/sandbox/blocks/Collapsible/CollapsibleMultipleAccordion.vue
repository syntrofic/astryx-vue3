<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Card, Collapsible, CollapsibleGroup, Stack, Text} from '@syntrofic/core';

/**
 * One Collapsible per Card, several open at once so the reader can compare
 * across them — the case type="multiple" is for.
 *
 * Here the triggers keep their own `large` type: each is the heading of its
 * own surface, not a row in a list, so the 17px semibold is doing the job it
 * was sized for. Compare with the FAQ and Showcase examples, where the rows
 * share a surface and the questions step down to body-semibold.
 */
export default defineComponent({
  name: "CollapsibleMultipleAccordion",
  setup() {
    return () => (h(CollapsibleGroup, { type: "multiple", defaultValue: ['features', 'pricing'] }, { default: () => [h(Stack, { gap: 2, maxWidth: 440 }, { default: () => [
                    h(Card, null, { default: () => [h(Collapsible, { trigger: "Features", value: "features" }, { default: () => [h(Text, { type: "body", color: "secondary" }, { default: () => ["Real-time collaboration, full version history, and granular permissions. Every plan includes unlimited documents and unlimited guests \u2014 seats are counted for editors only."] })] })] }),
                    h(Card, null, { default: () => [h(Collapsible, { trigger: "Pricing", value: "pricing" }, { default: () => [h(Stack, { gap: 2 }, { default: () => [
                                            h(Text, { type: "body", color: "secondary" }, { default: () => ["Free for up to 5 editors. Pro is $12 per editor per month billed annually, or $15 month to month."] }),
                                            h(Text, { type: "supporting" }, { default: () => ["Non-profit and education pricing is 50% off any paid plan."] })
                                        ] })] })] }),
                    h(Card, null, { default: () => [h(Collapsible, { trigger: "Integrations", value: "integrations" }, { default: () => [h(Text, { type: "body", color: "secondary" }, { default: () => ["Slack, GitHub, Jira, Figma, and 40 more through pre-built connectors, plus a REST API and outbound webhooks for anything not on the list."] })] })] })
                ] })] }));
  },
});
</script>
