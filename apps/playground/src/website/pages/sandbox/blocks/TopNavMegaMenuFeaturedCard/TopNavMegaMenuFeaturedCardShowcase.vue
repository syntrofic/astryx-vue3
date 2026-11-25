<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {TopNavMegaMenuFeaturedCard} from '@syntrofic/core';

export default defineComponent({
  name: "TopNavMegaMenuFeaturedCardShowcase",
  setup() {
    return () => (h(TopNavMegaMenuFeaturedCard, {
        title: "Introducing v2.0",
        description: "Our biggest release yet with new components, faster builds, and a refreshed design language.",
        linkLabel: "Explore the release",
        linkHref: "#release"
    }));
  },
});
</script>
