<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Collapsible, Divider, Stack, Text} from '@syntrofic/core';

/**
 * A flat list on the page background, no card and no group dividers — the
 * Dividers are placed by hand so the rows can carry different spacing than
 * `hasDividers` gives them.
 *
 * Rows, so the triggers take body-semibold rather than the default `large`:
 * these are peers in a list, not section headings. The metadata line under
 * each answer is `supporting`, the one place a third size earns its place.
 */
export default defineComponent({
  name: "CollapsibleWithoutCard",
  setup() {
    return () => (h(Stack, { gap: 3, maxWidth: 480 }, { default: () => [
            h(Collapsible, { trigger: h(Text, { type: "body", weight: "semibold" }, { default: () => ["Deployment details"] }), value: "deployment" }, { default: () => [h(Stack, { gap: 1 }, { default: () => [
                            h(Text, { type: "body", color: "secondary" }, { default: () => [
                                    "Build 4,182 shipped to production from ",
                                    h("code", null, ["main"]),
                                    ". 847 modules compiled with no warnings, and the bundle came in at 142 KB gzipped \u2014 3 KB under the budget."
                                ] }),
                            h(Text, { type: "supporting" }, { default: () => ["Deployed by Sarah Chen \u00B7 April 18, 3:42 PM \u00B7 2m 14s"] })
                        ] })] }),
            h(Divider, null),
            h(Collapsible, { trigger: h(Text, { type: "body", weight: "semibold" }, { default: () => ["Environment variables"] }), value: "environment" }, { default: () => [h(Stack, { gap: 1 }, { default: () => [
                            h(Text, { type: "body", color: "secondary" }, { default: () => ["12 variables configured across production and preview. Secrets are encrypted at rest with AES-256 and are never printed in build logs."] }),
                            h(Text, { type: "supporting" }, { default: () => ["Last updated March 30 by the deploy bot"] })
                        ] })] }),
            h(Divider, null),
            h(Collapsible, { trigger: h(Text, { type: "body", weight: "semibold" }, { default: () => ["Rollback"] }), value: "rollback" }, { default: () => [h(Stack, { gap: 1 }, { default: () => [
                            h(Text, { type: "body", color: "secondary" }, { default: () => ["The previous build stays warm for 24 hours, so a rollback swaps traffic back in a few seconds without a rebuild. After that window a rollback redeploys from source and takes about two minutes."] }),
                            h(Text, { type: "supporting" }, { default: () => ["Previous build 4,181 \u00B7 expires in 19h"] })
                        ] })] })
        ] }));
  },
});
</script>
