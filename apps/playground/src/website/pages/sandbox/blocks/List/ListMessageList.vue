<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Avatar, Badge, List, ListItem} from '@syntrofic/core';

export default defineComponent({
  name: "ListMessageList",
  setup() {
    return () => (h(List, { hasDividers: true }, { default: () => [
            h(ListItem, {
                label: "Alex Johnson",
                description: "Hey, are we still on for lunch tomorrow?",
                startContent: h(Avatar, { name: "Alex Johnson", size: 40 }),
                onClick: () => { },
                endContent: h(Badge, { label: "2" })
            }),
            h(ListItem, {
                label: "Sam Rivera",
                description: "I pushed the latest changes to the repo",
                startContent: h(Avatar, { name: "Sam Rivera", size: 40 }),
                onClick: () => { }
            }),
            h(ListItem, {
                label: "Jordan Lee",
                description: "Can you review the design spec when you get a chance?",
                startContent: h(Avatar, { name: "Jordan Lee", size: 40 }),
                onClick: () => { },
                endContent: h(Badge, { label: "5" })
            })
        ] }));
  },
});
</script>
