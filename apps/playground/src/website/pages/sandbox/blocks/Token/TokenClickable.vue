<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Stack, Text, Token} from '@syntrofic/core';

export default defineComponent({
  name: "TokenClickable",
  setup() {
    return () => (h(Stack, { direction: "vertical", gap: 4 }, { default: () => [
            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Click a token to view details"] }),
            h(Stack, { direction: "horizontal", gap: 2, wrap: "wrap" }, { default: () => [
                    h(Token, { label: "Bug", color: "red", onClick: () => { } }),
                    h(Token, { label: "Feature", color: "blue", onClick: () => { } }),
                    h(Token, { label: "Enhancement", color: "green", onClick: () => { } }),
                    h(Token, { label: "Documentation", color: "gray", onClick: () => { } })
                ] })
        ] }));
  },
});
</script>
