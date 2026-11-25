<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatLayoutScrollButton, Stack, Text} from '@syntrofic/core';

export default defineComponent({
  name: "ChatLayoutScrollButtonStates",
  setup() {
    return () => (h(Stack, { direction: "vertical", gap: 4 }, { default: () => [
            h(Stack, { direction: "vertical", gap: 1 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Hidden (user is at bottom)"] }),
                    h(ChatLayoutScrollButton, { isVisible: false, onClick: () => { } })
                ] }),
            h(Stack, { direction: "vertical", gap: 1 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Visible (user scrolled up)"] }),
                    h(ChatLayoutScrollButton, { isVisible: true, onClick: () => { } })
                ] }),
            h(Stack, { direction: "vertical", gap: 1 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Expanded with label (new messages arrived)"] }),
                    h(ChatLayoutScrollButton, { isVisible: true, label: "New messages", onClick: () => { } })
                ] })
        ] }));
  },
});
</script>
