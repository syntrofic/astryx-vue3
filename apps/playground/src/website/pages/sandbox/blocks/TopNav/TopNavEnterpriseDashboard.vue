<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h} from 'vue';
import {Button, Icon, NavIcon, TopNav, TopNavHeading, TopNavItem, useToast} from '@syntrofic/core';

import { PackageIcon, DocumentIcon, NotificationIcon } from '../../../../../templates/shared/templateIcons';
import { HomeIcon } from './blockIcons';
export default defineComponent({
  name: "TopNavEnterpriseDashboard",
  setup() {
    const showToast = useToast();
    return () => (h(TopNav, {
        label: "Main navigation",
        heading: h(TopNavHeading, { heading: "My App", logo: h(NavIcon, { icon: h(Icon, { icon: PackageIcon, size: "sm" }) }), headingHref: "#" }),
        startContent: h(Fragment, null, [
            h(TopNavItem, {
                label: "Dashboard",
                href: "#",
                isSelected: true,
                icon: h(Icon, { icon: HomeIcon, size: "sm" })
            }),
            h(TopNavItem, { label: "Reports", href: "#", icon: h(Icon, { icon: DocumentIcon, size: "sm" }) })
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
                onClick: () => showToast({ body: 'Demo: your notifications would open here' }),
                label: "Notifications",
                variant: "ghost",
                icon: h(Icon, { icon: NotificationIcon }),
                isIconOnly: true
            }),
            h(Button, { href: '#', label: "Upgrade", variant: "primary" })
        ])
    }));
  },
});
</script>
