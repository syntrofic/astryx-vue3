<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Citation, Stack, Text} from '@syntrofic/core';

export default defineComponent({
  name: "CitationInlineText",
  setup() {
    return () => (h(Stack, { direction: "vertical", gap: 4, style: { maxWidth: "560px" } }, { default: () => [
            h(Text, { type: "body" }, { default: () => [
                    "React uses a virtual DOM to minimize expensive DOM operations",
                    h(Citation, { source: { title: 'React Documentation', url: 'https://react.dev' }, number: 1, variant: "number" }),
                    ". This approach was inspired by earlier functional UI frameworks",
                    h(Citation, { source: {
                            title: 'Elm Architecture',
                            url: 'https://guide.elm-lang.org/architecture/',
                        }, number: 2, variant: "number" }),
                    "."
                ] }),
            h(Text, { type: "body" }, { default: () => [
                    "TypeScript adds static types to JavaScript for safer refactoring",
                    h(Citation, { source: {
                            title: 'TypeScript Documentation',
                            url: 'https://www.typescriptlang.org',
                            icon: 'https://www.typescriptlang.org/favicon-32x32.png',
                        }, number: 3, variant: "label" }),
                    "."
                ] })
        ] }));
  },
});
</script>
