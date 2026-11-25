<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Grid, TopNavMegaMenuItem} from '@syntrofic/core';

import { BoltIcon, DatabaseIcon } from './blockIcons';
export default defineComponent({
  name: "TopNavMegaMenuItemBasic",
  setup() {
    return () => (h(Grid, { columns: 2, gap: 2 }, { default: () => [
            h(TopNavMegaMenuItem, {
                title: "Edge Functions",
                description: "Run serverless code at the network edge",
                icon: h(BoltIcon, { width: 20, height: 20 }),
                href: "#edge"
            }),
            h(TopNavMegaMenuItem, {
                title: "Storage",
                description: "Object and file storage for your application",
                icon: h(DatabaseIcon, { width: 20, height: 20 }),
                href: "#storage"
            })
        ] }));
  },
});
</script>
