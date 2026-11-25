<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {BreadcrumbItem, Breadcrumbs, Icon, Text, VStack} from '@syntrofic/core';

import { HomeIcon } from './blockIcons';
export default defineComponent({
  name: "BreadcrumbItemShowcase",
  setup() {
    return () => (h(VStack, { gap: 4 }, { default: () => [
            h(VStack, { gap: 1 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["With start icon"] }),
                    h(Breadcrumbs, { label: "Breadcrumb with a start icon" }, { default: () => [
                            h(BreadcrumbItem, { href: "/", startIcon: h(Icon, { icon: HomeIcon, size: "sm" }) }, { default: () => ["Home"] }),
                            h(BreadcrumbItem, { href: "/docs" }, { default: () => ["Docs"] }),
                            h(BreadcrumbItem, { isCurrent: true }, { default: () => ["Components"] })
                        ] })
                ] }),
            h(VStack, { gap: 1 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["As current page (non-link)"] }),
                    h(Breadcrumbs, { label: "Breadcrumb ending on the current page" }, { default: () => [
                            h(BreadcrumbItem, { href: "/" }, { default: () => ["Home"] }),
                            h(BreadcrumbItem, { href: "/settings" }, { default: () => ["Settings"] }),
                            h(BreadcrumbItem, { isCurrent: true }, { default: () => ["Profile"] })
                        ] })
                ] }),
            h(VStack, { gap: 1 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Supporting variant"] }),
                    h(Breadcrumbs, { label: "Supporting breadcrumb", variant: "supporting" }, { default: () => [
                            h(BreadcrumbItem, { href: "/" }, { default: () => ["Home"] }),
                            h(BreadcrumbItem, { href: "/admin" }, { default: () => ["Admin"] }),
                            h(BreadcrumbItem, { href: "/admin/users" }, { default: () => ["Users"] }),
                            h(BreadcrumbItem, { isCurrent: true }, { default: () => ["Permissions"] })
                        ] })
                ] }),
            h(VStack, { gap: 1 }, { default: () => [
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["With onClick handler (no href)"] }),
                    h(Breadcrumbs, { label: "Breadcrumb with click handlers" }, { default: () => [
                            h(BreadcrumbItem, { onClick: () => { } }, { default: () => ["Dashboard"] }),
                            h(BreadcrumbItem, { onClick: () => { } }, { default: () => ["Projects"] }),
                            h(BreadcrumbItem, { isCurrent: true }, { default: () => ["Project Alpha"] })
                        ] })
                ] })
        ] }));
  },
});
</script>
