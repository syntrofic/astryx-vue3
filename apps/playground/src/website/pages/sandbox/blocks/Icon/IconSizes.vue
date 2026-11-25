<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {HStack, Icon, Text, VStack} from '@syntrofic/core';

export default defineComponent({
  name: "IconSizes",
  setup() {
    return () => (h(HStack, { gap: 4 }, { default: () => [
            h(VStack, { gap: 1, hAlign: "center" }, { default: () => [
                    h(Icon, { icon: "search", size: "xsm" }),
                    h(Text, { type: "supporting" }, { default: () => ["xsm"] })
                ] }),
            h(VStack, { gap: 1, hAlign: "center" }, { default: () => [
                    h(Icon, { icon: "search", size: "sm" }),
                    h(Text, { type: "supporting" }, { default: () => ["sm"] })
                ] }),
            h(VStack, { gap: 1, hAlign: "center" }, { default: () => [
                    h(Icon, { icon: "search", size: "md" }),
                    h(Text, { type: "supporting" }, { default: () => ["md"] })
                ] }),
            h(VStack, { gap: 1, hAlign: "center" }, { default: () => [
                    h(Icon, { icon: "search", size: "lg" }),
                    h(Text, { type: "supporting" }, { default: () => ["lg"] })
                ] })
        ] }));
  },
});
</script>
