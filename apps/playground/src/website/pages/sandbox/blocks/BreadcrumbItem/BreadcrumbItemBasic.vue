<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {BreadcrumbItem, Breadcrumbs} from '@syntrofic/core';

export default defineComponent({
  name: "BreadcrumbItemBasic",
  setup() {
    return () => (h(Breadcrumbs, null, { default: () => [
            h(BreadcrumbItem, { href: "/" }, { default: () => ["Home"] }),
            h(BreadcrumbItem, { href: "/settings" }, { default: () => ["Settings"] }),
            h(BreadcrumbItem, { isCurrent: true }, { default: () => ["Profile"] })
        ] }));
  },
});
</script>
