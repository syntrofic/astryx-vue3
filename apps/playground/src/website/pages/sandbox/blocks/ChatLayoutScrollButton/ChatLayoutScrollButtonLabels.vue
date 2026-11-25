<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatLayoutScrollButton, Stack, Text} from '@syntrofic/core';

export default defineComponent({
  name: "ChatLayoutScrollButtonLabels",
  setup() {
    return () => (h(Stack, { direction: "vertical", gap: 4 }, { default: () => [
            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Labels expand the button to give context"] }),
            h(Stack, { direction: "vertical", gap: 3 }, { default: () => [
                    h(ChatLayoutScrollButton, { isVisible: true, onClick: () => { } }),
                    h(ChatLayoutScrollButton, { isVisible: true, label: "New messages", onClick: () => { } }),
                    h(ChatLayoutScrollButton, { isVisible: true, label: "3 unread replies", onClick: () => { } })
                ] })
        ] }));
  },
});
</script>
