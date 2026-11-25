<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h, ref} from 'vue';
import {Badge, Button, Drawer, DrawerHeader, Layout, LayoutContent, Text} from '@syntrofic/core';

export default defineComponent({
  name: "DrawerHeaderSubtitleEndContent",
  setup() {
    const isOpen = ref(false);
    const setIsOpen = (next: typeof isOpen.value) => { isOpen.value = next; };
    return () => (h(Fragment, null, [
        h(Button, { label: "Open host details", onClick: () => setIsOpen(true) }),
        h(Drawer, {
            isOpen: isOpen.value,
            onOpenChange: setIsOpen,
            label: "web-prod-04",
            width: 360
        }, { default: () => [h(Layout, null, {
                    header: () => h(DrawerHeader, {
                        title: "web-prod-04",
                        subtitle: "us-east-1",
                        endContent: h(Badge, { label: "Healthy", variant: "success" }),
                        onOpenChange: setIsOpen
                    }),
                    content: () => h(LayoutContent, null, { default: () => [h(Text, { type: "body" }, { default: () => ["All 6 instances are passing readiness checks."] })] })
                })] })
    ]));
  },
});
</script>
