<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h, ref} from 'vue';
import {Button, Drawer, DrawerHeader, Layout, LayoutContent, Text} from '@syntrofic/core';

export default defineComponent({
  name: "DrawerHeaderWithCloseButton",
  setup() {
    const isOpen = ref(false);
    const setIsOpen = (next: typeof isOpen.value) => { isOpen.value = next; };
    return () => (h(Fragment, null, [
        h(Button, { label: "Open drawer", onClick: () => setIsOpen(true) }),
        h(Drawer, {
            isOpen: isOpen.value,
            onOpenChange: setIsOpen,
            label: "Details",
            width: 360
        }, { default: () => [h(Layout, null, {
                    header: () => h(DrawerHeader, { title: "Details", onOpenChange: setIsOpen }),
                    content: () => h(LayoutContent, null, { default: () => [h(Text, { type: "body" }, { default: () => ["Passing onOpenChange renders the close button, which calls it with false."] })] })
                })] })
    ]));
  },
});
</script>
