<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Button, Card, Center, Text, VStack, usePopover, useToast} from '@syntrofic/core';

export default defineComponent({
  setup() {
    const toast = useToast();
    const popover = usePopover({dialogLabel: 'Quick actions'});
    return () => h(Center, {height: 240}, {default: () => [
      h(Button, {label: 'Open actions', ref: popover.triggerRef, onClick: popover.toggle, ...popover.triggerProps}),
      popover.render(h(Card, {width: 220, padding: 3, variant: 'transparent'}, {default: () =>
        h(VStack, {gap: 2}, {default: () => [
          h(Text, {type: 'body', weight: 'bold'}, () => 'Quick actions'),
          h(Button, {label: 'Create task', size: 'sm', onClick: () => toast({body: 'Demo: a new task form would open here'})}),
          h(Button, {label: 'Share report', size: 'sm', variant: 'secondary', onClick: () => toast({body: 'Demo: share options would open here'})}),
        ]}),
      }), {placement: 'below', alignment: 'center'}),
    ]});
  },
});
</script>
