<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {useAttrs, useTemplateRef, watch} from 'vue';
import {cx, themeProps, type ClassInput} from '@syntrofic/core';
import {iconA11yProps} from './iconA11y';
import {iconColorStyles} from './colors';
import {opticalSize} from './variations';
import {registerWeightProbe} from './weightProbe';
import {weightedIconSymbolId, type WeightedSVGIconProps} from './WeightedSVGIcon';
import WeightedIconLayer from './WeightedIconLayer.vue';
import './svgIcon.css';

defineOptions({inheritAttrs: false});
const props = withDefaults(defineProps<Pick<WeightedSVGIconProps, 'icon' | 'size' | 'color' | 'weight' | 'sprite' | 'className'>>(), {
  size: 'md', color: 'primary', sprite: false,
});
const attrs = useAttrs();
const el = useTemplateRef<SVGSVGElement>('el');
defineExpose({el});
watch(el, element => {
  if (element) registerWeightProbe(element.ownerDocument);
}, {flush: 'post'});

function svgAttrs() {
  const {class: callerClass, style, ...rest} = attrs;
  return {
    ...iconA11yProps(rest as Pick<WeightedSVGIconProps, 'aria-label' | 'aria-labelledby'>),
    ...rest,
    class: cx('astryx-weighted-svg-icon__svg', callerClass as ClassInput, props.className),
    style: [props.weight == null ? undefined : {'--astryx-icon-weight': String(props.weight)}, style],
  };
}
</script>

<template>
  <span v-bind="themeProps('weighted-svg-icon', {size, color})" :style="[iconColorStyles[color], opticalSize[size]]">
    <span class="astryx-weighted-svg-icon__probe">
      <svg ref="el" xmlns="http://www.w3.org/2000/svg" :viewBox="icon.viewBox ?? '0 0 24 24'" v-bind="svgAttrs()">
        <use v-if="sprite" :href="`#${weightedIconSymbolId(icon)}`" />
        <template v-else>
          <WeightedIconLayer v-for="layer in icon.layers" :key="`${layer.from}-${layer.to}`" :layer="layer" />
        </template>
      </svg>
    </span>
  </span>
</template>
