<template>
  <span
    :ref="attach"
    v-bind="$attrs"
    role="img"
    :aria-label="label"
    :aria-describedby="isHydrating ? undefined : tooltip.describedBy"
    tabindex="0" />
  <TooltipLayer v-if="!isHydrating" />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.

import {useIsHydrating} from '../../composables/useIsHydrating';
import {resolveAnchor} from '../Layer';
import {useTooltip} from '../Tooltip';

defineOptions({inheritAttrs: false});

const props = defineProps<{label: string}>();
const isHydrating = useIsHydrating();
const tooltip = useTooltip({placement: 'above', focusTrigger: 'always'});
const TooltipLayer = () => tooltip.renderTooltip(props.label);

function attach(element: unknown): void {
  tooltip.ref(resolveAnchor(element));
}
</script>
