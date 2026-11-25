<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Badge, Link, MetadataList, MetadataListItem} from '@syntrofic/core';

export default defineComponent({
  name: "MetadataListItemShowcase",
  setup() {
    return () => (h(MetadataList, { title: "Project Details" }, { default: () => [
            h(MetadataListItem, { label: "Name" }, { default: () => ["Design System v2"] }),
            h(MetadataListItem, { label: "Status" }, { default: () => [h(Badge, { label: "Active", variant: "green" })] }),
            h(MetadataListItem, { label: "Owner" }, { default: () => [h(Link, { href: "#" }, { default: () => ["Alice Johnson"] })] }),
            h(MetadataListItem, { label: "Created" }, { default: () => ["January 15, 2025"] }),
            h(MetadataListItem, { label: "Priority" }, { default: () => [h(Badge, { label: "High", variant: "red" })] }),
            h(MetadataListItem, { label: "Repository" }, { default: () => [h(Link, { href: "#" }, { default: () => ["github.com/org/design-system"] })] })
        ] }));
  },
});
</script>
