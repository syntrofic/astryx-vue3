<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {HStack, Icon, IconButton, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "IconButtonTooltipIconButton",
  setup() {
    const showToast = useToast();
    return () => (h(HStack, { gap: 2 }, { default: () => [
            h(IconButton, {
                label: "Search",
                icon: h(Icon, { icon: "search", color: "inherit" }),
                variant: "ghost",
                tooltip: "Search items",
                onClick: () => showToast({ body: 'Demo: search would open here' })
            }),
            h(IconButton, {
                label: "Copy link",
                icon: h(Icon, { icon: "copy", color: "inherit" }),
                variant: "ghost",
                tooltip: "Copy to clipboard",
                onClick: () => showToast({ body: 'Demo: the link would be copied here' })
            }),
            h(IconButton, {
                label: "More options",
                icon: h(Icon, { icon: "moreHorizontal", color: "inherit" }),
                variant: "ghost",
                tooltip: "More options",
                onClick: () => showToast({ body: 'Demo: more options would open here' })
            })
        ] }));
  },
});
</script>
