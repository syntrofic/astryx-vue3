<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Stack, Text, Token} from '@syntrofic/core';

const COLORS = [
    { color: 'default' as const, label: 'Default' },
    { color: 'red' as const, label: 'Red' },
    { color: 'orange' as const, label: 'Orange' },
    { color: 'yellow' as const, label: 'Yellow' },
    { color: 'green' as const, label: 'Green' },
    { color: 'teal' as const, label: 'Teal' },
    { color: 'cyan' as const, label: 'Cyan' },
    { color: 'blue' as const, label: 'Blue' },
    { color: 'purple' as const, label: 'Purple' },
    { color: 'pink' as const, label: 'Pink' },
    { color: 'gray' as const, label: 'Gray' },
];
export default defineComponent({
  name: "TokenColors",
  setup() {
    return () => (h(Stack, {
        direction: "vertical",
        gap: 10,
        width: "100%",
        style: { maxWidth: "400px" }
    }, { default: () => [
            h(Stack, { direction: "vertical", gap: 2 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Default"] }),
                    h(Stack, { direction: "horizontal", gap: 1, wrap: "wrap" }, { default: () => [COLORS.map(({ color, label }) => (h(Token, { key: color, label: label, color: color })))] })
                ] }),
            h(Stack, { direction: "vertical", gap: 2 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Disabled"] }),
                    h(Stack, { direction: "horizontal", gap: 1, wrap: "wrap" }, { default: () => [COLORS.map(({ color, label }) => (h(Token, {
                                key: color,
                                label: label,
                                color: color,
                                isDisabled: true
                            })))] })
                ] })
        ] }));
  },
});
</script>
