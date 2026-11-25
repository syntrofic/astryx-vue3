<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {TopNavMegaMenuFeaturedCard} from '@syntrofic/core';

export default defineComponent({
  name: "TopNavMegaMenuFeaturedCardBasic",
  setup() {
    return () => (h(TopNavMegaMenuFeaturedCard, {
        title: "What's New",
        description: "Check out the latest features and improvements in the Q2 release.",
        linkLabel: "Read the changelog",
        linkHref: "#changelog"
    }));
  },
});
</script>
