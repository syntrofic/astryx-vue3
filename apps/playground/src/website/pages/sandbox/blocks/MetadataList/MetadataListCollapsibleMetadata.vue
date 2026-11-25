<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {MetadataList, MetadataListItem} from '@syntrofic/core';

export default defineComponent({
  name: "MetadataListCollapsibleMetadata",
  setup() {
    return () => (h(MetadataList, { maxNumOfItems: 3 }, { default: () => [
            h(MetadataListItem, { label: "Name" }, { default: () => ["MetadataList"] }),
            h(MetadataListItem, { label: "Status" }, { default: () => ["Active"] }),
            h(MetadataListItem, { label: "Owner" }, { default: () => ["Joey"] }),
            h(MetadataListItem, { label: "Created" }, { default: () => ["Jan 15, 2026"] }),
            h(MetadataListItem, { label: "Updated" }, { default: () => ["Mar 26, 2026"] }),
            h(MetadataListItem, { label: "Priority" }, { default: () => ["Tier 1"] })
        ] }));
  },
});
</script>
