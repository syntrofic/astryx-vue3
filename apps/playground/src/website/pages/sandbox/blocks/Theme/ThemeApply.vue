<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Button, Card, Heading, Section, Stack, Text, Theme, defineTheme, useToast} from '@syntrofic/core';

const forestTheme = defineTheme({
    name: 'forest-docs',
    tokens: {
        '--color-accent': ['#15803D', '#86EFAC'],
        '--color-background-card': ['#FFFFFF', '#0F3D24'],
        '--color-text-primary': ['#052E16', '#DCFCE7'],
        '--color-text-secondary': ['#166534', '#BBF7D0'],
        '--color-border': ['#BBF7D0', '#15803D66'],
    },
});
export default defineComponent({
  name: "ThemeApply",
  setup() {
    const showToast = useToast();
    return () => (h(Section, { variant: "muted", padding: 4, maxWidth: 420 }, { default: () => [h(Theme, { theme: forestTheme }, { default: () => [h(Card, { padding: 4, width: "100%" }, { default: () => [h(Stack, { direction: "vertical", gap: 3 }, { default: () => [
                                    h(Heading, { level: 4 }, { default: () => ["Forest workspace"] }),
                                    h(Text, { type: "body", color: "secondary" }, { default: () => ["Wrap any subtree to apply a theme locally."] }),
                                    h(Button, { label: "Create project", onClick: () => showToast({ body: 'Demo: a new project would be created here' }) })
                                ] })] })] })] }));
  },
});
</script>
