<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h, ref} from 'vue';
import {Button, Icon, MobileNav, SideNavItem, SideNavSection} from '@syntrofic/core';

import { HomeIcon, FolderIcon } from './blockIcons';
export default defineComponent({
  name: "MobileNavWithoutTitleMobileNav",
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
        h(MobileNav, { isOpen: isOpen.value, onOpenChange: open => setIsOpen(open) }, { default: () => [h(SideNavSection, { title: "Main" }, { default: () => [
                        h(SideNavItem, {
                            label: "Dashboard",
                            icon: HomeIcon,
                            isSelected: true,
                            href: "/dashboard"
                        }),
                        h(SideNavItem, { label: "Projects", icon: FolderIcon, href: "/projects" })
                    ] })] })
    ]));
  },
});
</script>
