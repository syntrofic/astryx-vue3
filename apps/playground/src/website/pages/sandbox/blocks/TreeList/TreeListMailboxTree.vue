<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Badge, TreeList} from '@syntrofic/core';

const noop = () => { };
export default defineComponent({
  name: "TreeListMailboxTree",
  setup() {
    return () => (h(TreeList, { items: [
            {
                id: 'inbox',
                label: 'Inbox',
                isExpanded: true,
                endContent: h(Badge, { label: "3" }),
                children: [
                    {
                        id: 'unread',
                        label: 'Unread',
                        onClick: noop,
                        endContent: h(Badge, { label: "3" }),
                    },
                    { id: 'starred', label: 'Starred', onClick: noop },
                ],
            },
            { id: 'sent', label: 'Sent', onClick: noop },
            {
                id: 'drafts',
                label: 'Drafts',
                onClick: noop,
                endContent: h(Badge, { label: "1" }),
            },
        ] }));
  },
});
</script>
