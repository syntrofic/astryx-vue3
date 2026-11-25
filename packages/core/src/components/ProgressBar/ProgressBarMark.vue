<template>
  <span
    :ref="attach"
    v-bind="$attrs"
    role="img"
    :aria-label="label"
    :aria-describedby="tooltip.describedBy"
    tabindex="0" />
  <TooltipLayer />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.

import {resolveAnchor} from '../Layer';
import {useTooltip} from '../Tooltip';

defineOptions({inheritAttrs: false});

const props = defineProps<{label: string}>();
const tooltip = useTooltip({placement: 'above', focusTrigger: 'always'});
const TooltipLayer = () => tooltip.renderTooltip(props.label);

function attach(element: unknown): void {
  tooltip.ref(resolveAnchor(element));
}
</script>
