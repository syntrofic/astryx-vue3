<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Icon, IconButton, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "IconButtonShowcase",
  setup() {
    const showToast = useToast();
    return () => (h(IconButton, { label: "Settings", icon: h(Icon, { icon: "wrench", color: "inherit" }), onClick: () => showToast({ body: 'Demo: settings would open here' }) }));
  },
});
</script>
