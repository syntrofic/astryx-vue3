<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {SyntaxTheme, useSyntaxTheme} from '@syntrofic/core';
import {githubLight} from '@syntrofic/core/theme/syntax';

const Keyword = defineComponent({setup() {
    const syntax = useSyntaxTheme();
    if (syntax == null) {
        return () => null;
    }
    return () => (h("svg", {
        width: "120",
        height: "40",
        role: "img",
        "aria-label": "Keyword color"
    }, [h("text", {
            x: "0",
            y: "28",
            direction: "ltr",
            fill: syntax.token('keyword'),
            'font-size': "24"
        }, ["const"])]));
}});
export default defineComponent({
  name: "useSyntaxThemeHookUsage",
  setup() {
    return () => (h(SyntaxTheme, { theme: githubLight }, { default: () => [h(Keyword, null)] }));
  },
});
</script>
