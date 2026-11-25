<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Stack, Text, Timer} from '@syntrofic/core';

export default defineComponent({
  name: "TimerTypography",
  setup() {
    const startedAt = Date.now() - 128000;
    return () => (h(Stack, { direction: "vertical", gap: 3 }, { default: () => [
            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Default"] }),
            h(Timer, { startTime: startedAt }),
            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Emphasized"] }),
            h(Timer, {
                startTime: startedAt,
                type: "body",
                size: "xl",
                color: "primary",
                weight: "semibold"
            })
        ] }));
  },
});
</script>
