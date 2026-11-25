<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {HStack, Icon, IconButton, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "IconButtonActionBar",
  setup() {
    const showToast = useToast();
    return () => (h(HStack, { gap: 1 }, { default: () => [
            h(IconButton, {
                label: "Search",
                icon: h(Icon, { icon: "search", color: "inherit" }),
                variant: "ghost",
                onClick: () => showToast({ body: 'Demo: search would open here' })
            }),
            h(IconButton, {
                label: "Copy",
                icon: h(Icon, { icon: "copy", color: "inherit" }),
                variant: "ghost",
                onClick: () => showToast({ body: 'Demo: the content would be copied here' })
            }),
            h(IconButton, {
                label: "Info",
                icon: h(Icon, { icon: "info", color: "inherit" }),
                variant: "ghost",
                onClick: () => showToast({ body: 'Demo: more information would open here' })
            }),
            h(IconButton, {
                label: "Menu",
                icon: h(Icon, { icon: "menu", color: "inherit" }),
                variant: "ghost",
                onClick: () => showToast({ body: 'Demo: the menu would open here' })
            }),
            h(IconButton, {
                label: "Close",
                icon: h(Icon, { icon: "close", color: "inherit" }),
                variant: "ghost",
                onClick: () => showToast({ body: 'Demo: this panel would close here' })
            })
        ] }));
  },
});
</script>
