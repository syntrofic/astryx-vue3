<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Card, Dialog, DialogHeader, Layout, LayoutContent, Text} from '@syntrofic/core';

export default defineComponent({
  name: "DialogHeaderShowcase",
  setup() {
    return () => (h(Dialog, { isOpen: true, isInline: true, onOpenChange: () => { } }, { default: () => [h(Layout, null, {
                header: () => h(DialogHeader, { title: "Edit Profile", subtitle: "Update your personal information", onOpenChange: () => { } }),
                content: () => h(LayoutContent, null, { default: () => [h(Card, { variant: "muted" }, { default: () => [h(Text, { type: "body", color: "secondary" }, { default: () => ["Dialog body content goes here."] })] })] })
            })] }));
  },
});
</script>
