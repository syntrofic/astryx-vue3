<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h} from 'vue';
import {TopNav, TopNavHeading, TopNavItem, TopNavMegaMenu, TopNavMegaMenuFeaturedCard, TopNavMegaMenuItem} from '@syntrofic/core';

import { RocketIcon, BookIcon, CodeIcon, ShieldIcon, SearchIcon, } from './blockIcons';
export default defineComponent({
  name: "TopNavMegaMenuShowcase",
  setup() {
    return () => (h(TopNav, {
        style: { width: "600px", maxWidth: '100%' },
        label: "Mega menu demo",
        heading: h(TopNavHeading, { heading: "DevTools" }),
        startContent: h(Fragment, null, [
            h(TopNavItem, { label: "Overview", href: "#", isSelected: true }),
            h(TopNavMegaMenu, { label: "Products", items: h(Fragment, null, [
                    h(TopNavMegaMenuItem, {
                        title: "Deploy",
                        description: "Ship to production in seconds",
                        icon: h(RocketIcon, { width: 20, height: 20 }),
                        href: "#deploy"
                    }),
                    h(TopNavMegaMenuItem, {
                        title: "Documentation",
                        description: "Guides, references, and tutorials",
                        icon: h(BookIcon, { width: 20, height: 20 }),
                        href: "#docs"
                    }),
                    h(TopNavMegaMenuItem, {
                        title: "API",
                        description: "Programmatic access to all features",
                        icon: h(CodeIcon, { width: 20, height: 20 }),
                        href: "#api"
                    }),
                    h(TopNavMegaMenuItem, {
                        title: "Security",
                        description: "Enterprise-grade protection",
                        icon: h(ShieldIcon, { width: 20, height: 20 }),
                        href: "#security"
                    })
                ]), featured: h(TopNavMegaMenuFeaturedCard, {
                    title: "What's New",
                    description: "Check out our latest features and improvements in the Q2 release.",
                    linkLabel: "Read the changelog",
                    linkHref: "#changelog"
                }) })
        ]),
        endContent: h(SearchIcon, { width: 20, height: 20 })
    }));
  },
});
</script>
