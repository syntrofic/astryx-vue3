<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, type ComponentPublicInstance} from 'vue';
import {Button, Center, Text, VStack, useHoverCard} from '@syntrofic/core';

export default defineComponent({
  setup() {
    const hoverCard = useHoverCard({placement: 'below', delay: 100, isDefaultOpen: true, label: 'Alex Morgan'});
    function setTrigger(value: Element | ComponentPublicInstance | null) {
      hoverCard.ref((value && '$el' in value ? value.$el : value) as HTMLElement | null);
    }
    return () => h(Center, {height: 220}, {default: () => [
      h(Button, {
        label: 'Hover profile', ref: setTrigger, 'aria-haspopup': 'dialog',
        'aria-controls': hoverCard.isOpen.value ? hoverCard.id : undefined,
        'aria-expanded': hoverCard.isOpen.value,
      }),
      hoverCard.renderHoverCard(() => h(VStack, {gap: 1}, {default: () => [
        h(Text, {type: 'body', weight: 'bold'}, () => 'Alex Morgan'),
        h(Text, {type: 'body', color: 'secondary'}, () => 'Staff designer · Product systems'),
        h(Text, {type: 'body', color: 'secondary'}, () => 'Owns interaction patterns for overlays and navigation.'),
      ]}), {placement: 'below', alignment: 'center'}),
    ]});
  },
});
</script>
