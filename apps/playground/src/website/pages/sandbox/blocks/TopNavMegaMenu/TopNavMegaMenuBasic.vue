<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h} from 'vue';
import {TopNav, TopNavHeading, TopNavItem, TopNavMegaMenu, TopNavMegaMenuItem} from '@syntrofic/core';

import { RocketIcon, BookIcon } from './blockIcons';
export default defineComponent({
  name: "TopNavMegaMenuBasic",
  setup() {
    return () => (h(TopNav, {
        style: { width: "600px", maxWidth: '100%' },
        label: "Main navigation",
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
                    })
                ]) })
        ])
    }));
  },
});
</script>
