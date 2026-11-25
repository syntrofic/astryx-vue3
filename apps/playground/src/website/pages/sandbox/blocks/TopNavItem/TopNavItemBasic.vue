<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h} from 'vue';
import {TopNav, TopNavHeading, TopNavItem} from '@syntrofic/core';

export default defineComponent({
  name: "TopNavItemBasic",
  setup() {
    return () => (h(TopNav, { label: "Main navigation", heading: h(TopNavHeading, { heading: "App" }), startContent: h(Fragment, null, [
            h(TopNavItem, { label: "Dashboard", href: "#", isSelected: true }),
            h(TopNavItem, { label: "Projects", href: "#" }),
            h(TopNavItem, { label: "Reports", href: "#" })
        ]) }));
  },
});
</script>
