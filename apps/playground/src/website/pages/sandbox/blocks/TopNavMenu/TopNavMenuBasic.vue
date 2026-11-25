<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h} from 'vue';
import {TopNav, TopNavHeading, TopNavItem, TopNavMenu} from '@syntrofic/core';

import { ChartIcon, SettingsIcon } from './blockIcons';
export default defineComponent({
  name: "TopNavMenuBasic",
  setup() {
    return () => (h(TopNav, {
        style: { width: "600px", maxWidth: '100%' },
        label: "Main navigation",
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
                        title: 'Settings',
                        description: 'Configure your workspace',
                        icon: h(SettingsIcon, null),
                        href: '#settings',
                    },
                ] })
        ])
    }));
  },
});
</script>
