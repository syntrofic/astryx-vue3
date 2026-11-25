<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Stack, Text, Timer} from '@syntrofic/core';

export default defineComponent({
  name: "TimerShowcase",
  setup() {
    const startedAt = Date.now() - 3753000;
    return () => (h(Stack, { direction: "vertical", gap: 4 }, { default: () => [
            h(Text, { type: "large", color: "primary", weight: "semibold" }, { default: () => ["Processing"] }),
            h(Stack, { direction: "horizontal", gap: 6, vAlign: "center" }, { default: () => [
                    h(Stack, { direction: "vertical", gap: 1 }, { default: () => [
                            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Elapsed"] }),
                            h(Timer, {
                                startTime: startedAt,
                                type: "body",
                                size: "xl",
                                color: "primary",
                                weight: "semibold"
                            })
                        ] }),
                    h(Stack, { direction: "vertical", gap: 1 }, { default: () => [
                            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Clock"] }),
                            h(Timer, {
                                format: "clock",
                                startTime: startedAt,
                                type: "body",
                                size: "xl",
                                color: "primary",
                                weight: "semibold"
                            })
                        ] })
                ] })
        ] }));
  },
});
</script>
