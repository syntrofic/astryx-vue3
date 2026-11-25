<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {ChatMessageList, ChatSystemMessage, Icon} from '@syntrofic/core';

import { SuccessIcon, UserRemoveIcon, UserAddIcon, } from './blockIcons';
export default defineComponent({
  name: "ChatSystemMessageStatusUpdates",
  setup() {
    return () => (h(ChatMessageList, null, { default: () => [
            h(ChatSystemMessage, { variant: "divider" }, { default: () => ["March 14, 2026"] }),
            h(ChatSystemMessage, { icon: h(Icon, { icon: UserAddIcon }) }, { default: () => ["Sarah Chen joined the conversation"] }),
            h(ChatSystemMessage, null, { default: () => ["Topic changed to \"Q2 Launch Planning\""] }),
            h(ChatSystemMessage, { variant: "divider" }, { default: () => ["March 15, 2026"] }),
            h(ChatSystemMessage, { icon: h(Icon, { icon: UserRemoveIcon }) }, { default: () => ["Alex Rivera left the conversation"] }),
            h(ChatSystemMessage, { variant: "divider" }, { default: () => ["Today"] }),
            h(ChatSystemMessage, { icon: h(Icon, { icon: SuccessIcon }) }, { default: () => ["Conversation marked as resolved"] })
        ] }));
  },
});
</script>
