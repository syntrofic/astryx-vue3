<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, type SVGAttributes} from 'vue';
import {SideNav, SideNavItem} from '@syntrofic/core';

function InboxIcon(props: SVGAttributes) {
    return (h("svg", {
        fill: "none",
        viewBox: "0 0 24 24",
        "stroke-width": 1.5,
        stroke: "currentColor",
        ...props
    }, [h("path", { "stroke-linecap": "round", "stroke-linejoin": "round", d: "M2.25 13.5h3.86a2.25 2.25 0 0 1 2.012 1.244l.256.512a2.25 2.25 0 0 0 2.013 1.244h3.218a2.25 2.25 0 0 0 2.013-1.244l.256-.512a2.25 2.25 0 0 1 2.013-1.244h3.859m-19.5.338V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18v-4.162c0-.224-.034-.447-.1-.661L19.24 5.338a2.25 2.25 0 0 0-2.15-1.588H6.911a2.25 2.25 0 0 0-2.15 1.588L2.35 13.177a2.25 2.25 0 0 0-.1.661Z" })]));
}
function DocumentIcon(props: SVGAttributes) {
    return (h("svg", {
        fill: "none",
        viewBox: "0 0 24 24",
        "stroke-width": 1.5,
        stroke: "currentColor",
        ...props
    }, [h("path", { "stroke-linecap": "round", "stroke-linejoin": "round", d: "M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" })]));
}
export default defineComponent({
  name: "SideNavItemBasic",
  setup() {
    return () => (h(SideNav, null, { default: () => [
            h(SideNavItem, {
                label: "Inbox",
                icon: InboxIcon,
                isSelected: true,
                href: "#"
            }),
            h(SideNavItem, { label: "Documents", icon: DocumentIcon, href: "#" })
        ] }));
  },
});
</script>
