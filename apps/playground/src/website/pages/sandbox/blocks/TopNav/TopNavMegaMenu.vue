<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h} from 'vue';
import {Button, Icon, NavIcon, TopNav, TopNavHeading, TopNavItem, TopNavMegaMenu, TopNavMegaMenuFeaturedCard, TopNavMegaMenuItem} from '@syntrofic/core';

import { PackageIcon, ShieldIcon, CodeIcon, GlobeIcon } from '../../../../../templates/shared/templateIcons';
import { ChartIcon, BoltIcon } from './blockIcons';
export default defineComponent({
  name: "TopNavMegaMenu",
  setup() {
    return () => (h(TopNav, {
        label: "Marketing navigation",
        heading: h(TopNavHeading, { heading: "My App", logo: h(NavIcon, { icon: h(Icon, { icon: PackageIcon, size: "sm" }) }), headingHref: "#" }),
        startContent: h(Fragment, null, [
            h(TopNavMegaMenu, { label: "Products", items: h(Fragment, null, [
                    h(TopNavMegaMenuItem, {
                        title: "Analytics",
                        description: "Track and analyze user behavior across your apps",
                        icon: h(ChartIcon, null),
                        href: "#analytics"
                    }),
                    h(TopNavMegaMenuItem, {
                        title: "Security",
                        description: "Enterprise-grade protection for your data",
                        icon: h(ShieldIcon, null),
                        href: "#security"
                    }),
                    h(TopNavMegaMenuItem, {
                        title: "Automation",
                        description: "Streamline workflows with intelligent tools",
                        icon: h(BoltIcon, null),
                        href: "#automation"
                    }),
                    h(TopNavMegaMenuItem, {
                        title: "Developer Tools",
                        description: "APIs, SDKs, and CLI for integration",
                        icon: h(CodeIcon, null),
                        href: "#dev-tools"
                    }),
                    h(TopNavMegaMenuItem, {
                        title: "Global Network",
                        description: "Low-latency edge infra in 40+ regions",
                        icon: h(GlobeIcon, null),
                        href: "#network"
                    })
                ]), featured: h(TopNavMegaMenuFeaturedCard, {
                    title: "What's new in v4.0",
                    description: "AI-powered analytics and real-time collaboration.",
                    image: "/template-assets/light-working-horizontal-1.png",
                    imageAlt: "Team collaboration",
                    linkLabel: "Read the announcement",
                    linkHref: "#announcement"
                }) }),
            h(TopNavItem, { label: "Pricing", href: "#" }),
            h(TopNavItem, { label: "Docs", href: "#" })
        ]),
        endContent: h(Fragment, null, [
            h(Button, { href: '#', label: "Sign in", variant: "ghost" }),
            h(Button, { href: '#', label: "Get started", variant: "primary" })
        ])
    }));
  },
});
</script>
