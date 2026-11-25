<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Badge, Stack, Text, Token} from '@syntrofic/core';

export default defineComponent({
  name: "TokenEndContent",
  setup() {
    return () => (h(Stack, { direction: "vertical", gap: 4 }, { default: () => [
            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Trailing badges for counts or status"] }),
            h(Stack, { direction: "horizontal", gap: 2, wrap: "wrap" }, { default: () => [
                    h(Token, { label: "Inbox", color: "blue", endContent: h(Badge, { variant: "info", label: 12 }) }),
                    h(Token, { label: "Reviews", color: "purple", endContent: h(Badge, { variant: "purple", label: 3 }) }),
                    h(Token, { label: "Resolved", color: "green", endContent: h(Badge, { variant: "success", label: "Done" }) })
                ] })
        ] }));
  },
});
</script>
