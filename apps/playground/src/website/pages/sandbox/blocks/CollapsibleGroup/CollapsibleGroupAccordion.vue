<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Collapsible, CollapsibleGroup, Stack, Text} from '@syntrofic/core';

/**
 * `density` sets the block padding on every row in the group, so a list of
 * sections can be tuned to the surface it sits on without touching the rows
 * themselves. It follows Table's scale, and pairs with `hasDividers`, which
 * turns it on at 'balanced' by default.
 *
 * - compact  — dense surfaces: sidebars, inspectors, a panel of many rows
 * - balanced — the default, and right for most page content
 * - spacious — a short list that is the main thing on the page
 *
 * Rows share a surface here, so the triggers take body-semibold rather than
 * the trigger's default 'large': at 17px semibold each row would read as its
 * own section heading.
 */
const SECTIONS = [
    {
        value: 'a',
        trigger: 'Region',
        body: 'Where your data is stored and processed. Changing region migrates existing data and can take up to an hour.',
    },
    {
        value: 'b',
        trigger: 'Retention',
        body: 'How long deleted items stay recoverable before being purged.',
    },
    {
        value: 'c',
        trigger: 'Audit log',
        body: 'Who can read the log, and how far back it reaches.',
    },
];
const DensityExample = defineComponent({props: {density: String, label: String}, setup(props) {
    return () => (h(Stack, { gap: 1 }, { default: () => [
            h(Text, { type: "supporting" }, { default: () => [props.label] }),
            h(CollapsibleGroup, {
                type: "single",
                hasDividers: true,
                density: props.density,
                defaultValue: "a"
            }, { default: () => [SECTIONS.map(section => (h(Collapsible, { key: section.value, value: section.value, trigger: h(Text, { type: "body", weight: "semibold" }, { default: () => [section.trigger] }) }, { default: () => [h(Text, { type: "body", color: "secondary" }, { default: () => [section.body] })] })))] })
        ] }));
}});
export default defineComponent({
  name: "CollapsibleGroupAccordion",
  setup() {
    return () => (h(Stack, { gap: 5, maxWidth: 420 }, { default: () => [
            h(DensityExample, { density: "compact", label: "compact" }),
            h(DensityExample, { density: "balanced", label: "balanced \u2014 the default" }),
            h(DensityExample, { density: "spacious", label: "spacious" })
        ] }));
  },
});
</script>
