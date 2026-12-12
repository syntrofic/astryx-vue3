<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.

import {TooltipDescribesContext} from './tooltipPresentInterest';
import {provide, computed, toValue, type MaybeRefOrGetter, type VNodeChild} from 'vue';
import {useLayerId} from '../Layer/layerId';
import Tooltip from './Tooltip.vue';

const props = defineProps<{
  anchorRef: MaybeRefOrGetter<HTMLElement | null>;
  content?: VNodeChild;
}>();
const emit = defineEmits<{hide: []}>();
provide(TooltipDescribesContext, false);
const id = useLayerId();
const anchor = computed(() => toValue(props.anchorRef));
</script>

<template>
  <Tooltip
    :id="id"
    :anchor="anchor"
    :content="content"
    :is-open="true"
    placement="above"
    @hide="emit('hide')">
    <template v-if="$slots.content" #content><slot name="content" /></template>
  </Tooltip>
</template>
