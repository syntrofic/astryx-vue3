<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {MetadataList, MetadataListItem} from '@syntrofic/core';

export default defineComponent({
  name: "MetadataListBasicMetadata",
  setup() {
    return () => (h(MetadataList, null, { default: () => [
            h(MetadataListItem, { label: "Name" }, { default: () => ["MetadataList"] }),
            h(MetadataListItem, { label: "Status" }, { default: () => ["Active"] }),
            h(MetadataListItem, { label: "Owner" }, { default: () => ["Joey"] })
        ] }));
  },
});
</script>
