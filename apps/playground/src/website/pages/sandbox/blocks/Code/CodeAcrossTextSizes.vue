<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Code, Heading, Text, VStack} from '@syntrofic/core';

export default defineComponent({
  name: "CodeAcrossTextSizes",
  setup() {
    return () => (h(VStack, { gap: 3 }, { default: () => [
            h(Heading, { level: 3 }, { default: () => [
                    "Heading with ",
                    h(Code, null, { default: () => ["inline code"] })
                ] }),
            h(Text, { type: "body" }, { default: () => [
                    "Body text with ",
                    h(Code, null, { default: () => ["inline code"] })
                ] }),
            h(Text, { type: "supporting" }, { default: () => [
                    "Supporting text with ",
                    h(Code, null, { default: () => ["inline code"] })
                ] }),
            h(Text, { type: "label" }, { default: () => [
                    "Label text with ",
                    h(Code, null, { default: () => ["inline code"] })
                ] })
        ] }));
  },
});
</script>
