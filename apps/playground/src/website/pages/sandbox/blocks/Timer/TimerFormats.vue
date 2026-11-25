<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Stack, Text, Timer} from '@syntrofic/core';

export default defineComponent({
  name: "TimerFormats",
  setup() {
    const startedAt = Date.now() - 3753000;
    return () => (h(Stack, { direction: "vertical", gap: 3 }, { default: () => [
            h(Stack, { direction: "horizontal", gap: 3, vAlign: "center" }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Elapsed"] }),
                    h(Timer, { startTime: startedAt, type: "body", color: "primary" })
                ] }),
            h(Stack, { direction: "horizontal", gap: 3, vAlign: "center" }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Clock"] }),
                    h(Timer, {
                        format: "clock",
                        startTime: startedAt,
                        type: "body",
                        color: "primary"
                    })
                ] })
        ] }));
  },
});
</script>
