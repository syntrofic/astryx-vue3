<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Badge, Button, Card, Grid, Heading, Section, Stack, Text, Theme, defineTheme, useToast} from '@syntrofic/core';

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
const ThemeCard = defineComponent({props: {label: {type: String, required: true}}, setup(props) {
    const showToast = useToast();
    return () => (h(Card, { padding: 4, width: "100%" }, { default: () => [h(Stack, { direction: "vertical", gap: 3 }, { default: () => [
                    h(Stack, { direction: "horizontal", gap: 2, vAlign: "center" }, { default: () => [
                            h(Heading, { level: 4 }, { default: () => [props.label] }),
                            h(Badge, { label: "Active", variant: "success" })
                        ] }),
                    h(Text, { type: "body", color: "secondary" }, { default: () => ["The same content inherits this provider's colors, typography, radius, and component treatment."] }),
                    h(Stack, { direction: "horizontal", gap: 2, wrap: "wrap" }, { default: () => [
                            h(Button, {
                                label: "Primary",
                                variant: "primary",
                                size: "sm",
                                onClick: () => showToast({ body: 'Demo: the primary action would run here' })
                            }),
                            h(Button, {
                                label: "Secondary",
                                variant: "secondary",
                                size: "sm",
                                onClick: () => showToast({ body: 'Demo: the secondary action would run here' })
                            }),
                            h(Button, {
                                label: "Ghost",
                                variant: "ghost",
                                size: "sm",
                                onClick: () => showToast({ body: 'Demo: the ghost action would run here' })
                            })
                        ] })
                ] })] }));
}});
export default defineComponent({
  name: "ThemeShowcase",
  setup() {
    return () => (h(Section, { variant: "muted", padding: 4, maxWidth: 600 }, { default: () => [h(Grid, { columns: { minWidth: 240, repeat: 'fit' }, gap: 3, width: "100%" }, { default: () => [
                    h(Theme, { theme: warmTheme }, { default: () => [h(ThemeCard, { label: "Warm" })] }),
                    h(Theme, { theme: forestTheme }, { default: () => [h(ThemeCard, { label: "Forest" })] })
                ] })] }));
  },
});
</script>
