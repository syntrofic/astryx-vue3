<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {List, ListItem} from '@syntrofic/core';

export default defineComponent({
  name: "ListBulletedFeatures",
  setup() {
    return () => (h(List, { listStyle: "disc" }, { default: () => [
            h(ListItem, { label: "Accessible by default" }),
            h(ListItem, { label: "Themeable with StyleX" }),
            h(ListItem, { label: "Composable and extensible" })
        ] }));
  },
});
</script>
