<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Citation, Stack, Text} from '@syntrofic/core';

export default defineComponent({
  name: "CitationShowcase",
  setup() {
    return () => (h(Stack, { direction: "vertical", gap: 6 }, { default: () => [
            h(Stack, { direction: "vertical", gap: 2 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Label variant"] }),
                    h(Stack, { direction: "horizontal", gap: 2, style: { flexWrap: 'wrap' } }, { default: () => [
                            h(Citation, { source: { title: 'React Documentation', url: 'https://react.dev' }, number: 1, variant: "label" }),
                            h(Citation, { source: {
                                    title: 'GitHub',
                                    url: 'https://github.com',
                                    icon: 'https://github.githubassets.com/favicons/favicon.svg',
                                }, number: 2, variant: "label" }),
                            h(Citation, { source: { title: 'Internal reference' }, number: 3, variant: "label" })
                        ] })
                ] }),
            h(Stack, { direction: "vertical", gap: 2 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Number variant"] }),
                    h(Stack, { direction: "horizontal", gap: 2 }, { default: () => [
                            h(Citation, { source: {
                                    title: 'TypeScript Handbook',
                                    url: 'https://typescriptlang.org',
                                }, number: 1, variant: "number" }),
                            h(Citation, { source: {
                                    title: 'MDN Web Docs',
                                    url: 'https://developer.mozilla.org',
                                }, number: 2, variant: "number" }),
                            h(Citation, { source: { title: 'W3C Specification' }, number: 3, variant: "number" })
                        ] })
                ] })
        ] }));
  },
});
</script>
