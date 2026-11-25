<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Banner, Button, List, ListItem, Stack, Text, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "BannerCollapsibleContent",
  setup() {
    const showToast = useToast();
    return () => (h(Banner, {
        status: "warning",
        title: "Configuration changes detected",
        description: "Review the changes before they take effect.",
        endContent: h(Button, {
            label: "Review",
            variant: "secondary",
            size: "sm",
            onClick: () => showToast({
                body: 'Demo: the changed settings would open for review here',
            })
        }),
        isDismissable: true,
        collapsible: { defaultIsOpen: true }
    }, { default: () => [h(Stack, { direction: "vertical", gap: 2 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Changed settings:"] }),
                    h(List, { density: "compact" }, { default: () => [
                            h(ListItem, { label: "Authentication method updated" }),
                            h(ListItem, { label: "Rate limits modified" })
                        ] })
                ] })] }));
  },
});
</script>
