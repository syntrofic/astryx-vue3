<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {HStack, Icon, Text, VStack} from '@syntrofic/core';

const statuses = [
    {
        icon: 'success' as const,
        color: 'success' as const,
        label: 'Deployed successfully',
    },
    {
        icon: 'warning' as const,
        color: 'warning' as const,
        label: 'Build has warnings',
    },
    { icon: 'error' as const, color: 'error' as const, label: 'Pipeline failed' },
    {
        icon: 'info' as const,
        color: 'accent' as const,
        label: 'New version available',
    },
] as const;
export default defineComponent({
  name: "IconStatusIcons",
  setup() {
    return () => (h(VStack, { gap: 3 }, { default: () => [statuses.map(status => (h(HStack, { key: status.label, gap: 2, vAlign: "center" }, { default: () => [
                    h(Icon, { icon: status.icon, color: status.color, size: "sm" }),
                    h(Text, { type: "body" }, { default: () => [status.label] })
                ] })))] }));
  },
});
</script>
