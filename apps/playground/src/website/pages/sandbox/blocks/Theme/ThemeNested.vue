<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Button, Card, Heading, Section, Stack, Text, Theme, defineTheme, useToast} from '@syntrofic/core';

const warmTheme = defineTheme({
    name: 'warm-docs',
    tokens: {
        '--color-accent': ['#D97706', '#FBBF24'],
        '--color-background-surface': ['#FFF7ED', '#1F1300'],
        '--color-background-card': ['#FFFBEB', '#2A1A05'],
        '--color-text-primary': ['#3B2F15', '#FEF3C7'],
        '--color-text-secondary': ['#92400E', '#FCD34D'],
        '--color-border': ['#FED7AA', '#92400E66'],
        '--radius-container': '20px',
    },
});
const forestTheme = defineTheme({
    name: 'forest-docs',
    tokens: {
        '--color-accent': ['#15803D', '#86EFAC'],
        '--color-background-surface': ['#F0FDF4', '#052E16'],
        '--color-background-card': ['#FFFFFF', '#0F3D24'],
        '--color-text-primary': ['#052E16', '#DCFCE7'],
        '--color-text-secondary': ['#166534', '#BBF7D0'],
        '--color-border': ['#BBF7D0', '#15803D66'],
        '--radius-container': '8px',
    },
});
export default defineComponent({
  name: "ThemeNested",
  setup() {
    const showToast = useToast();
    return () => (h(Section, { variant: "muted", padding: 4, maxWidth: 460 }, { default: () => [h(Theme, { theme: warmTheme }, { default: () => [h(Card, { padding: 4, width: "100%" }, { default: () => [h(Stack, { direction: "vertical", gap: 4 }, { default: () => [
                                    h(Stack, { direction: "vertical", gap: 2 }, { default: () => [
                                            h(Heading, { level: 4 }, { default: () => ["Outer Warm theme"] }),
                                            h(Text, { type: "body", color: "secondary" }, { default: () => ["The parent section uses Warm."] })
                                        ] }),
                                    h(Theme, { theme: forestTheme }, { default: () => [h(Card, { padding: 3, width: "100%" }, { default: () => [h(Stack, { direction: "vertical", gap: 2 }, { default: () => [
                                                            h(Text, { type: "body", weight: "bold" }, { default: () => ["Nested Forest section"] }),
                                                            h(Button, { label: "Nested action", size: "sm", onClick: () => showToast({
                                                                    body: 'Demo: the nested action would run here',
                                                                }) })
                                                        ] })] })] })
                                ] })] })] })] }));
  },
});
</script>
