<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Text, Timer} from '@syntrofic/core';

export default defineComponent({
  name: "TimerInline",
  setup() {
    return () => (h(Text, { type: "body", color: "primary" }, { default: () => [
            "Processing for ",
            h(Timer, { type: "inherit", color: "inherit" })
        ] }));
  },
});
</script>
