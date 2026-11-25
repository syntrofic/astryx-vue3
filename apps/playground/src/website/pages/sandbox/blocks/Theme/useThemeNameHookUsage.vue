<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Card, Text, Theme, defineTheme, useThemeName} from '@syntrofic/core';

const harborTheme = defineTheme({
    name: 'harbor',
    tokens: {
        '--color-accent': ['#1D4ED8', '#93C5FD'],
        '--color-background-card': ['#FFFFFF', '#0F172A'],
        '--color-text-primary': ['#0F172A', '#E2E8F0'],
    },
});
const ThemeName = defineComponent({setup() {
    const name = useThemeName();
    return () => h(Text, { type: "body" }, { default: () => [name.value ?? 'No theme'] });
}});
export default defineComponent({
  name: "useThemeNameHookUsage",
  setup() {
    return () => (h(Theme, { theme: harborTheme }, { default: () => [h(Card, { padding: 4, width: 280 }, { default: () => [h(ThemeName, null)] })] }));
  },
});
</script>
