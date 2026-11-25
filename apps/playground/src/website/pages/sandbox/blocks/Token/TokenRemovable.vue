<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Stack, Text, Token} from '@syntrofic/core';

export default defineComponent({
  name: "TokenRemovable",
  setup() {
    return () => (h(Stack, { direction: "vertical", gap: 10 }, { default: () => [
            h(Stack, { direction: "vertical", gap: 2 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Active filters"] }),
                    h(Stack, { direction: "horizontal", gap: 2, wrap: "wrap" }, { default: () => [
                            h(Token, { label: "Status: Open", color: "green", onRemove: () => { } }),
                            h(Token, { label: "Priority: High", color: "red", onRemove: () => { } }),
                            h(Token, { label: "Team: Design", color: "purple", onRemove: () => { } })
                        ] })
                ] }),
            h(Stack, { direction: "vertical", gap: 2 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Selected recipients"] }),
                    h(Stack, { direction: "horizontal", gap: 2, wrap: "wrap" }, { default: () => [
                            h(Token, { label: "Sarah Chen", color: "blue", onRemove: () => { } }),
                            h(Token, { label: "Alex Rivera", color: "blue", onRemove: () => { } }),
                            h(Token, { label: "Jordan Lee", color: "blue", onRemove: () => { } })
                        ] })
                ] })
        ] }));
  },
});
</script>
