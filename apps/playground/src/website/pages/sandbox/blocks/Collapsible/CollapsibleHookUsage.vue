<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, useId} from 'vue';
import {Button, Card, Text, VStack, useCollapsible} from '@syntrofic/core';

export default defineComponent({
  name: "CollapsibleHookUsage",
  setup() {
    const detailsId = useId();
    const disclosure = useCollapsible({
        isCollapsible: { defaultIsOpen: true },
        value: 'release-notes',
    });
    return () => (h(Card, { width: 360, padding: 4 }, { default: () => [h(VStack, { gap: 3 }, { default: () => [
                    h(Text, { type: "body", weight: "bold" }, { default: () => ["Release checklist"] }),
                    h(Button, {
                        label: disclosure.isOpen.value ? 'Hide details' : 'Show details',
                        variant: "secondary",
                        "aria-controls": detailsId,
                        "aria-expanded": disclosure.isOpen.value,
                        onClick: disclosure.toggle
                    }),
                    disclosure.isOpen.value && (h("div", { id: detailsId, role: "region", "aria-label": "Release checklist details" }, [h(Text, { type: "body", color: "secondary" }, { default: () => ["Review docs, run visual checks, and confirm keyboard behavior before shipping the component update."] })]))
                ] })] }));
  },
});
</script>
