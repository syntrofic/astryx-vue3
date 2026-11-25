<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h, provide, ref} from 'vue';
import {AppShellMobileContext, HStack, MobileNav, MobileNavToggle, SideNavItem, SideNavSection, Text} from '@syntrofic/core';

export default defineComponent({
  name: "MobileNavToggleShowcase",
  setup() {
    const isOpen = ref(false);
    const setIsOpen = (next: typeof isOpen.value) => { isOpen.value = next; };
    provide(AppShellMobileContext, {
        isMobile: true,
        get isMobileNavOpen() { return isOpen.value; },
        toggleMobileNav: () => setIsOpen(!isOpen.value),
        openMobileNav: () => setIsOpen(true),
        closeMobileNav: () => setIsOpen(false),
        isMobileNavEnabled: true,
        hasAutoToggle: false,
    });
    return () => (h(Fragment, null, [
        h(HStack, { gap: 3, vAlign: "center" }, { default: () => [
                h(MobileNavToggle, null),
                h(Text, { type: "body", weight: "bold" }, { default: () => ["Page title"] })
            ] }),
        h(MobileNav, { isOpen: isOpen.value, onOpenChange: setIsOpen, header: "Navigation" }, { default: () => [h(SideNavSection, { title: "Pages" }, { default: () => [
                        h(SideNavItem, { label: "Home", isSelected: true, href: "#" }),
                        h(SideNavItem, { label: "Settings", href: "#" })
                    ] })] })
    ]));
  },
});
</script>
