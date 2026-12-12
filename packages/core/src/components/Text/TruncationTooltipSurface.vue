<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {provide} from 'vue';
import {TooltipDescribesContext} from '../Tooltip/tooltipPresentInterest';
import Tooltip from '../Tooltip/Tooltip.vue';

// The full text is already available in the accessibility tree.
provide(TooltipDescribesContext, false);
</script>

<template>
  <Tooltip><template #content><slot name="content" /></template></Tooltip>
</template>
