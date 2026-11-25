<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h, ref} from 'vue';
import {Button, Icon, MobileNav, SideNavItem, SideNavSection} from '@syntrofic/core';

export default defineComponent({
  name: "MobileNavShowcase",
  setup() {
    const isOpen = ref(false);
    const setIsOpen = (next: typeof isOpen.value) => { isOpen.value = next; };
    return () => (h(Fragment, null, [
        h(Button, {
            label: "Open Navigation",
            icon: h(Icon, { icon: "menu", color: "inherit" }),
            variant: "ghost",
            onClick: () => setIsOpen(true),
            isIconOnly: true
        }),
        h(MobileNav, { isOpen: isOpen.value, onOpenChange: setIsOpen, header: "Navigation" }, { default: () => [
                h(SideNavSection, { title: "Main" }, { default: () => [
                        h(SideNavItem, { label: "Dashboard", isSelected: true, href: "/dashboard" }),
                        h(SideNavItem, { label: "Projects", href: "/projects" }),
                        h(SideNavItem, { label: "Analytics", href: "/analytics" })
                    ] }),
                h(SideNavSection, { title: "Settings" }, { default: () => [
                        h(SideNavItem, { label: "General", href: "/settings" }),
                        h(SideNavItem, { label: "Team", href: "/team" })
                    ] })
            ] })
    ]));
  },
});
</script>
