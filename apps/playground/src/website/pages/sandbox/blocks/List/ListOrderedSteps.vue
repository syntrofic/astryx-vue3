<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {List, ListItem} from '@syntrofic/core';

export default defineComponent({
  name: "ListOrderedSteps",
  setup() {
    return () => (h(List, { listStyle: "decimal" }, { default: () => [
            h(ListItem, { label: "Install the package", description: "npm install @astryxdesign/core" }),
            h(ListItem, { label: "Import components", description: "import { List } from '@astryxdesign/core'" }),
            h(ListItem, { label: "Start building", description: "Use components in your app" })
        ] }));
  },
});
</script>
