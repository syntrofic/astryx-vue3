<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h} from 'vue';
import {Button, Icon, NavIcon, TopNav, TopNavHeading, TopNavItem, TopNavMenu, useToast} from '@syntrofic/core';

import { PackageIcon, ShieldIcon, CodeIcon, UserCircleIcon } from '../../../../../templates/shared/templateIcons';
import { ChartIcon, BoltIcon } from './blockIcons';
export default defineComponent({
  name: "TopNavHoverMenu",
  setup() {
    const showToast = useToast();
    return () => (h(TopNav, {
        label: "Main navigation",
        heading: h(TopNavHeading, { heading: "My App", logo: h(NavIcon, { icon: h(Icon, { icon: PackageIcon, size: "sm" }) }), headingHref: "#" }),
        startContent: h(Fragment, null, [
            h(TopNavItem, { label: "Home", href: "#", isSelected: true }),
            h(TopNavMenu, { label: "Products", items: [
                    {
                        title: 'Analytics',
                        description: 'Track and analyze user behavior',
                        icon: h(ChartIcon, null),
                        href: '#analytics',
                    },
                    {
                        title: 'Security',
                        description: 'Enterprise-grade protection',
                        icon: h(ShieldIcon, null),
                        href: '#security',
                    },
                    {
                        title: 'Automation',
                        description: 'Streamline your workflows',
                        icon: h(BoltIcon, null),
                        href: '#automation',
                    },
                    {
                        title: 'Developer Tools',
                        description: 'APIs, SDKs, and CLI tools',
                        icon: h(CodeIcon, null),
                        href: '#dev-tools',
                    },
                ] }),
            h(TopNavItem, { label: "Pricing", href: "#" })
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
