<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {HStack, Icon, Text, VStack} from '@syntrofic/core';

const colors = [
    'blue',
    'red',
    'green',
    'gray',
    'cyan',
    'teal',
    'yellow',
    'orange',
    'pink',
    'purple',
] as const;
export default defineComponent({
  name: "IconNonSemanticColors",
  setup() {
    return () => (h(HStack, { gap: 4, wrap: "wrap" }, { default: () => [colors.map(color => (h(VStack, { key: color, gap: 1, hAlign: "center" }, { default: () => [
                    h(Icon, { icon: "search", color: color }),
                    h(Text, { type: "supporting" }, { default: () => [color] })
                ] })))] }));
  },
});
</script>
