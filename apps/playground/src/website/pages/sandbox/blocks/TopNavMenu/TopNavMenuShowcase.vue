<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h} from 'vue';
import {Button, TopNav, TopNavHeading, TopNavItem, TopNavMenu, useToast} from '@syntrofic/core';

import { ChartIcon, SettingsIcon, SearchIcon, UsersIcon, } from './blockIcons';
export default defineComponent({
  name: "TopNavMenuShowcase",
  setup() {
    const showToast = useToast();
    return () => (h(TopNav, {
        style: { width: "600px", maxWidth: '100%' },
        label: "Menu demo",
        heading: h(TopNavHeading, { heading: "Platform" }),
        startContent: h(Fragment, null, [
            h(TopNavItem, { label: "Home", href: "#", isSelected: true }),
            h(TopNavMenu, { label: "Tools", items: [
                    {
                        title: 'Analytics',
                        description: 'View traffic and engagement metrics',
                        icon: h(ChartIcon, null),
                        href: '#analytics',
                    },
                    {
                        title: 'Team Members',
                        description: 'Manage your team and permissions',
                        icon: h(UsersIcon, null),
                        href: '#team',
                    },
                    {
                        title: 'Settings',
                        description: 'Configure your workspace',
                        icon: h(SettingsIcon, null),
                        href: '#settings',
                    },
                ] })
        ]),
        endContent: h(Button, {
            label: "Search",
            variant: "ghost",
            icon: h(SearchIcon, null),
            isIconOnly: true,
            onClick: () => showToast({ body: 'Demo: search would open here' })
        })
    }));
  },
});
</script>
