<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Icon, NavIcon, TopNav, TopNavHeading} from '@syntrofic/core';

export default defineComponent({
  name: "TopNavHeadingBasic",
  setup() {
    return () => (h(TopNav, { label: "Product navigation", heading: h(TopNavHeading, { heading: "Acme Platform", logo: h(NavIcon, { icon: h(Icon, { icon: "viewColumns" }) }), headingHref: "/" }) }));
  },
});
</script>
