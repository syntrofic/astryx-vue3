<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h, ref} from 'vue';
import {Button, MobileNav, SideNavItem, SideNavSection} from '@syntrofic/core';

import { SettingsIcon, UsersIcon } from './blockIcons';
export default defineComponent({
  name: "MobileNavEndSideMobileNav",
  setup() {
    const isOpen = ref(false);
    const setIsOpen = (next: typeof isOpen.value) => { isOpen.value = next; };
    return () => (h(Fragment, null, [
        h(Button, { label: "Open from Right", onClick: () => setIsOpen(true) }),
        h(MobileNav, {
            isOpen: isOpen.value,
            onOpenChange: open => setIsOpen(open),
            header: "Settings",
            side: "end"
        }, { default: () => [h(SideNavSection, { title: "Settings" }, { default: () => [
                        h(SideNavItem, { label: "General", icon: SettingsIcon, href: "/settings" }),
                        h(SideNavItem, { label: "Team", icon: UsersIcon, href: "/team" })
                    ] })] })
    ]));
  },
});
</script>
