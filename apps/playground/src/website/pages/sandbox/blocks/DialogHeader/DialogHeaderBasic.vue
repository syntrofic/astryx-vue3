<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Dialog, DialogHeader, Layout, LayoutContent, Text} from '@syntrofic/core';

export default defineComponent({
  name: "DialogHeaderBasic",
  setup() {
    return () => (h(Dialog, { isOpen: true, isInline: true, onOpenChange: () => { } }, { default: () => [h(Layout, null, {
                header: () => h(DialogHeader, { title: "Invite teammates", subtitle: "Send invitations to join your workspace", onOpenChange: () => { } }),
                content: () => h(LayoutContent, null, { default: () => [h(Text, { type: "body", color: "secondary" }, { default: () => ["Dialog body content goes here."] })] })
            })] }));
  },
});
</script>
