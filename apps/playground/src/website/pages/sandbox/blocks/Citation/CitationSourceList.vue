<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Citation, Stack, Text} from '@syntrofic/core';

const sources = [
    {
        title: 'React Documentation',
        url: 'https://react.dev',
        icon: 'https://react.dev/favicon-32x32.png',
    },
    {
        title: 'TypeScript Handbook',
        url: 'https://www.typescriptlang.org/docs/handbook/',
        icon: 'https://www.typescriptlang.org/favicon-32x32.png',
    },
    {
        title: 'MDN Web Docs',
        url: 'https://developer.mozilla.org',
        icon: 'https://developer.mozilla.org/favicon-48x48.cbbd161b.png',
    },
    {
        title: 'W3C WAI-ARIA Specification',
        url: 'https://www.w3.org/TR/wai-aria/',
    },
];
export default defineComponent({
  name: "CitationSourceList",
  setup() {
    return () => (h(Stack, { direction: "vertical", gap: 3 }, { default: () => [
            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Sources"] }),
            h(Stack, { direction: "horizontal", gap: 2, style: { flexWrap: 'wrap' } }, { default: () => [sources.map((source, i) => (h(Citation, {
                        key: source.title,
                        source: source,
                        number: i + 1,
                        variant: "label"
                    })))] })
        ] }));
  },
});
</script>
