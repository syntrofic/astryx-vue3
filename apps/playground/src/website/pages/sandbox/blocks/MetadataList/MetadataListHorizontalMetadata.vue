<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {MetadataList, MetadataListItem} from '@syntrofic/core';

export default defineComponent({
  name: "MetadataListHorizontalMetadata",
  setup() {
    return () => (h(MetadataList, { orientation: "horizontal" }, { default: () => [
            h(MetadataListItem, { label: "Status" }, { default: () => ["Active"] }),
            h(MetadataListItem, { label: "Type" }, { default: () => ["Premium"] }),
            h(MetadataListItem, { label: "Owner" }, { default: () => ["Joey"] }),
            h(MetadataListItem, { label: "Created" }, { default: () => ["Jan 15, 2026"] })
        ] }));
  },
});
</script>
