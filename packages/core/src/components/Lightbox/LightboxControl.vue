<template>
  <!--
    官方 control()：无 zoom 时 Button 自己承载 place + controlButton 类；
    有 zoom 时外面套一层 span（place + controlBacking），Button 只承载
    controlButton，图标使用 on-dark 颜色。DOM 层级与官方逐条一致。
  -->
  <span v-if="hasZoom" :class="['astryx-lightbox__control-backing', placeClass]">
    <IconButton
      :icon="icon"
      :label="label"
      variant="ghost"
      :is-disabled="isDisabled"
      class="astryx-lightbox__control-button"
      @click="emit('click', $event)">
      <template #icon>
        <Icon :icon="icon" size="sm" color="inherit" :class="iconClass" />
      </template>
    </IconButton>
  </span>
  <IconButton
    v-else
    :icon="icon"
    :label="label"
    variant="ghost"
    :is-disabled="isDisabled"
    :class="[placeClass, 'astryx-lightbox__control-button']"
    @click="emit('click', $event)">
    <template #icon>
      <Icon :icon="icon" size="sm" color="inherit" :class="iconClass" />
    </template>
  </IconButton>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Lightbox/Lightbox.tsx 的 control() 渲染函数

/**
 * @file LightboxControl.vue
 * @input icon / label / isDisabled / hasZoom / isMirrored / placeClass
 * @output 查看器的一个控件：IconButton（ghost，sm 图标）；hasZoom 时外面多一层
 *   controlBacking span（与官方 Lightbox.tsx `control()` 完全同形）
 * @position Lightbox 私有子组件；不对外导出。
 */

import {computed} from 'vue';
import Icon from '../Icon/Icon.vue';
import type {IconName, IconType, NamespacedIconName} from '../Icon';
import IconButton from '../IconButton/IconButton.vue';

/** 官方 `control()` 的 `icon: ComponentProps<typeof Icon>['icon']`（= IconProps['icon']）。 */
type LightboxControlIcon = IconType | IconName | NamespacedIconName;

defineOptions({name: 'AstryxLightboxControl'});

const props = withDefaults(
  defineProps<{
    /**
     * 官方 `ComponentProps<typeof Icon>['icon']`：语义图标名 / namespaced 扩展键 /
     * SVG 图标组件。Lightbox 只传 'close' | 'chevronLeft' | 'chevronRight'，
     * 但类型面与官方一致，不在这里收窄成三个字面量。
     */
    icon: LightboxControlIcon;
    /** IconButton 的 aria-label。 */
    label: string;
    isDisabled?: boolean;
    /** 官方 hasZoom：控件落在 Lightbox 自己的 backing 上。 */
    hasZoom?: boolean;
    /** 官方 rtlStyles.mirror：RTL 下镜像图标。 */
    isMirrored?: boolean;
    /** 官方 place 样式对应的内部类（closeButton / navButton+navPrev…）。 */
    placeClass: string;
  }>(),
  {isDisabled: false, hasZoom: false, isMirrored: false},
);

const emit = defineEmits<{click: [event: MouseEvent]}>();

/** 官方 `xstyle={[isMirrored && rtlStyles.mirror, hasZoom && styles.controlIcon]}`。 */
const iconClass = computed(() => {
  const classes: string[] = [];
  if (props.isMirrored) classes.push('astryx-lightbox--icon-mirror');
  if (props.hasZoom) classes.push('astryx-lightbox--icon-control');
  return classes.length > 0 ? classes : undefined;
});
</script>
