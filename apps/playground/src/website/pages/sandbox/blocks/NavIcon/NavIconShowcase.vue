<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {HStack, Icon, NavIcon} from '@syntrofic/core';

export default defineComponent({
  name: "NavIconShowcase",
  setup() {
    return () => (h(HStack, { gap: 4, vAlign: "center" }, { default: () => [
            h(NavIcon, { icon: h(Icon, { icon: "search" }) }),
            h(NavIcon, { icon: h(Icon, { icon: "calendar" }) }),
            h(NavIcon, { icon: h(Icon, { icon: "wrench" }) })
        ] }));
  },
});
</script>
