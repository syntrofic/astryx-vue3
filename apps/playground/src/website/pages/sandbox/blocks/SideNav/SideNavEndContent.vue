<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, type SVGAttributes} from 'vue';
import {Badge, MoreMenu, SideNav, SideNavHeading, SideNavItem, SideNavSection, Text} from '@syntrofic/core';

function HomeIcon(props: SVGAttributes) {
    return (h("svg", {
        fill: "none",
        viewBox: "0 0 24 24",
        width: "1em",
        height: "1em",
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
function ChartBarIcon(props: SVGAttributes) {
    return (h("svg", {
        fill: "none",
        viewBox: "0 0 24 24",
        "stroke-width": 1.5,
        stroke: "currentColor",
        ...props
    }, [h("path", { "stroke-linecap": "round", "stroke-linejoin": "round", d: "M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z" })]));
}
function UserGroupIcon(props: SVGAttributes) {
    return (h("svg", {
        fill: "none",
        viewBox: "0 0 24 24",
        "stroke-width": 1.5,
        stroke: "currentColor",
        ...props
    }, [h("path", { "stroke-linecap": "round", "stroke-linejoin": "round", d: "M18 18.72a9.094 9.094 0 0 0 3.741-.479 3 3 0 0 0-4.682-2.72m.94 3.198.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0 1 12 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 0 1 6 18.719m12 0a5.971 5.971 0 0 0-.941-3.197m0 0A5.995 5.995 0 0 0 12 12.75a5.995 5.995 0 0 0-5.058 2.772m0 0a3 3 0 0 0-4.681 2.72 8.986 8.986 0 0 0 3.74.477m.94-3.197a5.971 5.971 0 0 0-.94 3.197M15 6.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm6 3a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Zm-13.5 0a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Z" })]));
}
export default defineComponent({
  name: "SideNavEndContent",
  setup() {
    return () => (h(SideNav, { header: h(SideNavHeading, { heading: "My App", headingHref: "/" }) }, { default: () => [h(SideNavSection, { title: "Navigation", isHeaderHidden: true }, { default: () => [
                    h(SideNavItem, {
                        label: "Dashboard",
                        icon: HomeIcon,
                        isSelected: true,
                        href: "/dashboard",
                        endContent: h(MoreMenu, { size: "sm", items: [
                                { label: 'Pin to top', onClick: () => { } },
                                { label: 'Rename', onClick: () => { } },
                            ] })
                    }),
                    h(SideNavItem, {
                        label: "Projects",
                        icon: FolderIcon,
                        href: "/projects",
                        endContent: h(Badge, { label: 12 })
                    }),
                    h(SideNavItem, {
                        label: "Analytics",
                        icon: ChartBarIcon,
                        href: "/analytics",
                        endContent: h(Badge, { label: "New" })
                    }),
                    h(SideNavItem, {
                        label: "Team",
                        icon: UserGroupIcon,
                        href: "/team",
                        endContent: h(Text, { type: "supporting", color: "secondary" }, { default: () => ["8 members"] })
                    })
                ] })] }));
  },
});
</script>
