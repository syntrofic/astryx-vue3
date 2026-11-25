<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {HStack, MetadataList, MetadataListItem, Token} from '@syntrofic/core';

export default defineComponent({
  name: "MetadataListMultiColumnMetadata",
  setup() {
    return () => (h(MetadataList, { columns: "multi" }, { default: () => [
            h(MetadataListItem, { label: "Name" }, { default: () => ["MetadataList"] }),
            h(MetadataListItem, { label: "Status" }, { default: () => ["Active"] }),
            h(MetadataListItem, { label: "Owner" }, { default: () => ["Joey"] }),
            h(MetadataListItem, { label: "Created" }, { default: () => ["Jan 15, 2026"] }),
            h(MetadataListItem, { label: "Tags" }, { default: () => [h(HStack, { gap: 1 }, { default: () => [
                            h(Token, { label: "component" }),
                            h(Token, { label: "xds" })
                        ] })] }),
            h(MetadataListItem, { label: "Priority" }, { default: () => ["Tier 1"] })
        ] }));
  },
});
</script>
