<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h} from 'vue';
import {Button, Icon, NavIcon, TopNav, TopNavHeading, TopNavItem, useToast} from '@syntrofic/core';

import { PackageIcon, UserCircleIcon } from '../../../../../templates/shared/templateIcons';
export default defineComponent({
  name: "TopNavWithLogo",
  setup() {
    const showToast = useToast();
    return () => (h(TopNav, {
        label: "Main navigation",
        heading: h(TopNavHeading, { heading: "My App", logo: h(NavIcon, { icon: h(Icon, { icon: PackageIcon, size: "sm" }) }), headingHref: "#" }),
        startContent: h(Fragment, null, [
            h(TopNavItem, { label: "Overview", href: "#", isSelected: true }),
            h(TopNavItem, { label: "Analytics", href: "#" }),
            h(TopNavItem, { label: "Reports", href: "#" })
        ]),
        endContent: h(Button, {
            label: "Profile",
            variant: "ghost",
            icon: h(UserCircleIcon, null),
            isIconOnly: true,
            onClick: () => showToast({ body: 'Demo: your profile menu would open here' })
        })
    }));
  },
});
</script>
