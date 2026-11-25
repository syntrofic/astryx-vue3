<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h} from 'vue';
import {Button, Icon, NavIcon, TopNav, TopNavHeading, TopNavItem, useToast} from '@syntrofic/core';

import { PackageIcon, UserCircleIcon } from '../../../../../templates/shared/templateIcons';
export default defineComponent({
  name: "TopNavCenteredNavigation",
  setup() {
    const showToast = useToast();
    return () => (h(TopNav, {
        label: "Main navigation",
        heading: h(TopNavHeading, { heading: "My App", logo: h(NavIcon, { icon: h(Icon, { icon: PackageIcon, size: "sm" }) }), headingHref: "#" }),
        centerContent: h(Fragment, null, [
            h(TopNavItem, { label: "Home", href: "#", isSelected: true }),
            h(TopNavItem, { label: "Products", href: "#" }),
            h(TopNavItem, { label: "About", href: "#" })
        ]),
        endContent: h(Fragment, null, [
            h(Button, {
                onClick: () => showToast({ body: 'Demo: search would open here' }),
                label: "Search",
                variant: "ghost",
                icon: h(Icon, { icon: "search", color: "inherit" }),
                isIconOnly: true
            }),
            h(Button, {
                onClick: () => showToast({ body: 'Demo: your profile menu would open here' }),
                label: "Profile",
                variant: "ghost",
                icon: h(UserCircleIcon, null),
                isIconOnly: true
            })
        ])
    }));
  },
});
</script>
