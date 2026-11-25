<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Section, Stack, Text} from '@syntrofic/core';

export default defineComponent({
  name: "SectionVariants",
  setup() {
    return () => (h(Stack, { direction: "vertical", gap: 6 }, { default: () => [
            h(Section, { variant: "section", padding: 5 }, { default: () => [h(Stack, { direction: "vertical", gap: 1 }, { default: () => [
                            h(Text, { type: "body", weight: "bold" }, { default: () => ["Section"] }),
                            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["White background."] })
                        ] })] }),
            h(Section, { variant: "muted", padding: 5 }, { default: () => [h(Stack, { direction: "vertical", gap: 1 }, { default: () => [
                            h(Text, { type: "body", weight: "bold" }, { default: () => ["Wash"] }),
                            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Gray background."] })
                        ] })] }),
            h(Stack, { direction: "vertical" }, { default: () => [h(Section, { variant: "transparent", padding: 5 }, { default: () => [h(Stack, { direction: "vertical", gap: 1 }, { default: () => [
                                    h(Text, { type: "body", weight: "bold" }, { default: () => ["Transparent"] }),
                                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["No background, shows the color behind it."] })
                                ] })] })] })
        ] }));
  },
});
</script>
