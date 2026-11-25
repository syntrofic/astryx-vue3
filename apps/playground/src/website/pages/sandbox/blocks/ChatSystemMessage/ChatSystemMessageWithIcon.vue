<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatMessageList, ChatSystemMessage, Icon, Stack, Text} from '@syntrofic/core';

import { LockIcon, ShieldIcon, SparklesIcon, UserAddIcon, } from './blockIcons';
export default defineComponent({
  name: "ChatSystemMessageWithIcon",
  setup() {
    return () => (h(Stack, { direction: "vertical", gap: 4 }, { default: () => [
            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Icons reinforce the message type"] }),
            h(ChatMessageList, null, { default: () => [
                    h(ChatSystemMessage, { icon: h(Icon, { icon: UserAddIcon }) }, { default: () => ["Jordan was added to the conversation"] }),
                    h(ChatSystemMessage, { icon: h(Icon, { icon: LockIcon }) }, { default: () => ["Messages are end-to-end encrypted"] }),
                    h(ChatSystemMessage, { icon: h(Icon, { icon: SparklesIcon }) }, { default: () => ["Agent is generating a response\u2026"] }),
                    h(ChatSystemMessage, { icon: h(Icon, { icon: ShieldIcon }) }, { default: () => ["Conversation verified by admin"] })
                ] })
        ] }));
  },
});
</script>
