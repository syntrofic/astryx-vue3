<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, type SVGAttributes} from 'vue';
import {SideNav, SideNavCollapseButton, SideNavHeading, SideNavItem, SideNavSection} from '@syntrofic/core';

function HomeIcon(props: SVGAttributes) {
    return (h("svg", {
        fill: "none",
        viewBox: "0 0 24 24",
        "stroke-width": 1.5,
        stroke: "currentColor",
        ...props
    }, [h("path", { "stroke-linecap": "round", "stroke-linejoin": "round", d: "m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" })]));
}
function FolderIcon(props: SVGAttributes) {
    return (h("svg", {
        fill: "none",
        viewBox: "0 0 24 24",
        "stroke-width": 1.5,
        stroke: "currentColor",
        ...props
    }, [h("path", { "stroke-linecap": "round", "stroke-linejoin": "round", d: "M2.25 12.75V12A2.25 2.25 0 0 1 4.5 9.75h15A2.25 2.25 0 0 1 21.75 12v.75m-8.69-6.44-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z" })]));
}
export default defineComponent({
  name: "SideNavCollapseButtonShowcase",
  setup() {
    return () => (h(SideNav, { collapsible: { hasButton: false }, header: h(SideNavHeading, { heading: "Workspace" }), footerIcons: h(SideNavCollapseButton, null) }, { default: () => [h(SideNavSection, { title: "Main" }, { default: () => [
                    h(SideNavItem, {
                        label: "Home",
                        icon: HomeIcon,
                        isSelected: true,
                        href: "#"
                    }),
                    h(SideNavItem, { label: "Projects", icon: FolderIcon, href: "#" })
                ] })] }));
  },
});
</script>
