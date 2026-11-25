<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {HStack, SideNav, SideNavHeading} from '@syntrofic/core';

function AppIcon() {
    return (h("svg", {
        width: "20",
        height: "20",
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "1.5"
    }, [h("path", { "stroke-linecap": "round", "stroke-linejoin": "round", d: "M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25a2.25 2.25 0 0 1-2.25-2.25v-2.25Z" })]));
}
export default defineComponent({
  name: "SideNavHeadingShowcase",
  setup() {
    return () => (h(HStack, { gap: 6 }, { default: () => [
            h(SideNav, { "aria-label": "Side navigation with a heading", header: h(SideNavHeading, { heading: "Analytics", icon: h(AppIcon, null), headingHref: "/" }) }, { default: () => [null] }),
            h(SideNav, { "aria-label": "Side navigation with a heading, superheading and subheading", header: h(SideNavHeading, {
                    heading: "Analytics",
                    icon: h(AppIcon, null),
                    superheading: "Acme Corp",
                    subheading: "Production",
                    headingHref: "/"
                }) }, { default: () => [null] })
        ] }));
  },
});
</script>
