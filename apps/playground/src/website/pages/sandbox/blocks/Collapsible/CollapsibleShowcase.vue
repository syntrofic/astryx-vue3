<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Card, Collapsible, CollapsibleGroup, Stack, Text} from '@syntrofic/core';

/**
 * Rows inside one card, coordinated so only one is open at a time.
 *
 * Triggers take body-semibold rather than the trigger's default `large`: three
 * rows sharing a single surface are peers, and at 17px semibold each would
 * read as its own section heading. Keep `large` for the case it is for — one
 * Collapsible per card or per Section, where the trigger really is the
 * heading of that surface (see the Multiple Mode and Controlled examples).
 */
export default defineComponent({
  name: "CollapsibleShowcase",
  setup() {
    return () => (h(Card, { width: 420, maxWidth: "100%" }, { default: () => [h(CollapsibleGroup, { type: "single", defaultValue: "notifications" }, { default: () => [h(Stack, { gap: 4 }, { default: () => [
                            h(Collapsible, { trigger: h(Text, { type: "body", weight: "semibold" }, { default: () => ["General"] }), value: "general" }, { default: () => [h(Text, { type: "body", color: "secondary" }, { default: () => ["Display name, language, and time zone. Time zone drives every date shown in the product, including scheduled reports."] })] }),
                            h(Collapsible, { trigger: h(Text, { type: "body", weight: "semibold" }, { default: () => ["Notifications"] }), value: "notifications" }, { default: () => [h(Stack, { gap: 2 }, { default: () => [
                                            h(Text, { type: "body", color: "secondary" }, { default: () => ["Choose which email and push notifications you receive. Mentions and direct messages are always delivered \u2014 everything else can be turned off or batched into a daily digest."] }),
                                            h(Text, { type: "body", color: "secondary" }, { default: () => ["Quiet hours pause push notifications overnight in your local time zone without affecting email."] })
                                        ] })] }),
                            h(Collapsible, { trigger: h(Text, { type: "body", weight: "semibold" }, { default: () => ["Privacy"] }), value: "privacy" }, { default: () => [h(Text, { type: "body", color: "secondary" }, { default: () => ["Control who can see your profile and activity, and whether your workspace appears in search for people outside your organization."] })] })
                        ] })] })] }));
  },
});
</script>
