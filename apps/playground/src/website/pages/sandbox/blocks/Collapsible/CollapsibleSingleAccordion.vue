<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Collapsible, CollapsibleGroup, Section, Stack, Text} from '@syntrofic/core';

/**
 * type="single": opening one section closes the others, so only one body of
 * content competes for attention at a time. Use `defaultValue` to pre-expand
 * whichever section a first-time reader needs.
 *
 * Each Collapsible owns a Section, so the trigger is that section's heading
 * and keeps its own `large` type.
 */
export default defineComponent({
  name: "CollapsibleSingleAccordion",
  setup() {
    return () => (h(CollapsibleGroup, { type: "single", defaultValue: "general" }, { default: () => [h(Stack, { gap: 2, maxWidth: 440 }, { default: () => [
                    h(Section, null, { default: () => [h(Collapsible, { trigger: "General", value: "general" }, { default: () => [h(Text, { type: "body", color: "secondary" }, { default: () => ["Language, time zone, and date format. Time zone drives every timestamp in the product, including exports and scheduled reports."] })] })] }),
                    h(Section, null, { default: () => [h(Collapsible, { trigger: "Privacy", value: "privacy" }, { default: () => [h(Text, { type: "body", color: "secondary" }, { default: () => ["Control who can see your profile and activity. Turning off discovery also removes you from @-mention autocomplete for people outside your workspace."] })] })] }),
                    h(Section, null, { default: () => [h(Collapsible, { trigger: "Notifications", value: "notifications" }, { default: () => [h(Text, { type: "body", color: "secondary" }, { default: () => ["Choose what you are notified about and how it reaches you. Mentions always come through; everything else can be batched into a daily digest."] })] })] })
                ] })] }));
  },
});
</script>
