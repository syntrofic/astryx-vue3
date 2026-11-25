<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Button, Card, Heading, Section, Selector, Stack, Text, Theme, defineTheme, useToast} from '@syntrofic/core';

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
const themes = {
    Warm: warmTheme,
    Forest: forestTheme,
};
type ThemeName = keyof typeof themes;
export default defineComponent({
  name: "ThemeSwitcher",
  setup() {
    const showToast = useToast();
    const themeName = ref<ThemeName>('Warm');
    const setThemeName = (next: ThemeName) => { themeName.value = next; };
    return () => (h(Section, { variant: "muted", padding: 4, maxWidth: 420 }, { default: () => [h(Stack, { direction: "vertical", gap: 3 }, { default: () => [
                    h(Selector, {
                        label: "Theme",
                        value: themeName.value,
                        options: Object.keys(themes),
                        onChange: (next: string | null) => setThemeName(next as ThemeName)
                    }),
                    h(Theme, { theme: themes[themeName.value] }, { default: () => [h(Card, { padding: 4, width: "100%" }, { default: () => [h(Stack, { direction: "vertical", gap: 3 }, { default: () => [
                                            h(Heading, { level: 4 }, { default: () => [
                                                    themeName.value,
                                                    "preview"
                                                ] }),
                                            h(Text, { type: "body", color: "secondary" }, { default: () => ["Switching the theme object updates all tokens and component styles below the provider."] }),
                                            h(Button, { label: "Save changes", onClick: () => showToast({ body: 'Demo: your changes would be saved here' }) })
                                        ] })] })] })
                ] })] }));
  },
});
</script>
