<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Button, Card, Center, Text, VStack, useLayer} from '@syntrofic/core';

export default defineComponent({
  name: "LayerHookUsage",
  setup() {
    const layer = useLayer({ mode: 'context', lightDismiss: true });
    return () => (h(Center, { height: 220 }, { default: () => [
            h(Button, { label: layer.isOpen.value ? 'Hide layer' : 'Show layer', ref: (instance: unknown) => layer.ref((instance as {
                    el?: HTMLElement;
                } | null)?.el ?? null), onClick: layer.isOpen.value ? layer.hide : layer.show }),
            layer.render(h(Card, { padding: 3 }, { default: () => [h(VStack, { gap: 1 }, { default: () => [
                            h(Text, { type: "body", weight: "bold" }, { default: () => ["Anchored content"] }),
                            h(Text, { type: "body", color: "secondary" }, { default: () => ["useLayer provides positioning; you own semantics and surface."] })
                        ] })] }), { placement: 'below', alignment: 'center' })
        ] }));
  },
});
</script>
