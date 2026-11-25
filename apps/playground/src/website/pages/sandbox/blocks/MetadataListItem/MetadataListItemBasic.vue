<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Badge, MetadataList, MetadataListItem} from '@syntrofic/core';

export default defineComponent({
  name: "MetadataListItemBasic",
  setup() {
    return () => (h(MetadataList, { title: "Deployment" }, { default: () => [
            h(MetadataListItem, { label: "Environment" }, { default: () => ["Production"] }),
            h(MetadataListItem, { label: "Status" }, { default: () => [h(Badge, { label: "Healthy", variant: "green" })] }),
            h(MetadataListItem, { label: "Version" }, { default: () => ["v2.14.0"] }),
            h(MetadataListItem, { label: "Last deployed" }, { default: () => ["June 12, 2026"] })
        ] }));
  },
});
</script>
