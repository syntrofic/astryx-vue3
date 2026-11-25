<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Button, Center, useTooltip} from '@syntrofic/core';

export default defineComponent({
  setup() {
    const tooltip = useTooltip({placement: 'above', delay: 100});
    return () => h(Center, null, {default: () => [
      h(Button, {label: 'Using hook directly', ref: tooltip.ref, 'aria-describedby': tooltip.describedBy}),
      tooltip.renderTooltip('Tooltip via hook'),
    ]});
  },
});
</script>
