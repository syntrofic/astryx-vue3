<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Card, Center, Icon, Stack, Text} from '@syntrofic/core';

import { InboxIcon } from './blockIcons';
export default defineComponent({
  name: "CenterInsideACard",
  setup() {
    return () => (h(Card, { width: 400, maxWidth: "100%" }, { default: () => [h(Center, { height: 200 }, { default: () => [h(Stack, { direction: "vertical", gap: 2, hAlign: "center" }, { default: () => [
                            h(Icon, { icon: InboxIcon, size: "lg", color: "secondary" }),
                            h(Text, { type: "body", weight: "bold" }, { default: () => ["No messages yet"] }),
                            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Messages from your team will appear here."] })
                        ] })] })] }));
  },
});
</script>
