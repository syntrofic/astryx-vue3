<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h} from 'vue';
import {Icon, NavIcon, TopNav, TopNavHeading, TopNavItem, TopNavMenu} from '@syntrofic/core';

import { PackageIcon, ShieldIcon } from '../../../../../templates/shared/templateIcons';
import { ChartIcon } from './blockIcons';
export default defineComponent({
  name: "TopNavMultipleDropdowns",
  setup() {
    return () => (h(TopNav, { label: "Main navigation", heading: h(TopNavHeading, { heading: "My App", logo: h(NavIcon, { icon: h(Icon, { icon: PackageIcon, size: "sm" }) }), headingHref: "#" }), startContent: h(Fragment, null, [
            h(TopNavMenu, { label: "Products", items: [
                    {
                        title: 'Analytics',
                        description: 'Track behavior',
                        icon: h(ChartIcon, null),
                        href: '#',
                    },
                    {
                        title: 'Security',
                        description: 'Enterprise protection',
                        icon: h(ShieldIcon, null),
                        href: '#',
                    },
                ] }),
            h(TopNavMenu, { label: "Resources", items: [
                    { title: 'Documentation', href: '#' },
                    { title: 'API Reference', href: '#' },
                    { title: 'Community Forum', href: '#' },
                ] }),
            h(TopNavItem, { label: "Pricing", href: "#" })
        ]) }));
  },
});
</script>
