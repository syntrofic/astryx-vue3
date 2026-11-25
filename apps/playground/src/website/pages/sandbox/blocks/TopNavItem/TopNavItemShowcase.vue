<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h} from 'vue';
import {Icon, TopNav, TopNavHeading, TopNavItem} from '@syntrofic/core';

function HomeIcon() {
    return (h("svg", {
        width: "16",
        height: "16",
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "1.5"
    }, [h("path", { "stroke-linecap": "round", "stroke-linejoin": "round", d: "m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" })]));
}
export default defineComponent({
  name: "TopNavItemShowcase",
  setup() {
    return () => (h(TopNav, {
        style: { width: "600px", maxWidth: '100%' },
        label: "Navigation items demo",
        heading: h(TopNavHeading, { heading: "App" }),
        startContent: h(Fragment, null, [
            h(TopNavItem, {
                label: "Dashboard",
                href: "#",
                isSelected: true,
                icon: h(HomeIcon, null)
            }),
            h(TopNavItem, { label: "Projects", href: "#" }),
            h(TopNavItem, { label: "Reports", href: "#" }),
            h(TopNavItem, { label: "Archived", href: "#", isDisabled: true })
        ]),
        endContent: h(Icon, { icon: "search" })
    }));
  },
});
</script>
