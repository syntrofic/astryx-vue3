<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {HStack, Token, VStack} from '@syntrofic/core';

export default defineComponent({
  name: "StackDirections",
  setup() {
    return () => (h(HStack, { gap: 10, hAlign: "center", wrap: "wrap" }, { default: () => [
            h(HStack, { gap: 2, vAlign: "center" }, { default: () => [
                    h(Token, { label: "Horizontal" }),
                    h(Token, { label: "Horizontal" }),
                    h(Token, { label: "Horizontal" })
                ] }),
            h(VStack, { gap: 2 }, { default: () => [
                    h(Token, { label: "Vertical" }),
                    h(Token, { label: "Vertical" }),
                    h(Token, { label: "Vertical" })
                ] })
        ] }));
  },
});
</script>
