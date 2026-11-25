<template>
  <div
    ref="rootEl"
    v-bind="rootAttrs"
    :class="rootClass"
    :style="rootStyle"
    :data-container="container"
    :data-divider="hasDivider ? 'true' : undefined">
    <div class="astryx-drawer-header__wrapper">
      <div
        class="astryx-drawer-header"
        :class="{'astryx-drawer-header--end-block-comp': shouldCompensateEndBlock && (hasEndContent || hasOpenChange)}">
        <div
          v-if="hasStartContent"
          class="astryx-drawer-header-start-content astryx-drawer-header__actions astryx-drawer-header__start-slot">
          <slot name="start-content">{{ startContent }}</slot>
        </div>
        <div class="astryx-drawer-header-title-block astryx-drawer-header__title-block">
          <Heading :level="2" class="astryx-drawer-header__title">
            <slot name="title">{{ title }}</slot>
          </Heading>
          <Text v-if="hasSubtitle" type="body" size="sm" color="secondary">
            <slot name="subtitle">{{ subtitle }}</slot>
          </Text>
        </div>
        <div
          v-if="hasEndContent || hasOpenChange"
          class="astryx-drawer-header-end-content astryx-drawer-header__actions astryx-drawer-header__end-slot"
          :class="{
            'astryx-drawer-header--end-block-comp': shouldCompensateEndBlock,
            'astryx-drawer-header--end-inline-comp': shouldCompensateEndInline,
          }">
          <slot name="end-content">{{ endContent }}</slot>
          <Button
            v-if="hasOpenChange"
            variant="ghost"
            :label="closeLabel"
            :tooltip="closeLabel"
            :is-icon-only="true"
            @click="handleClose">
            <template #icon>
              <Icon icon="close" color="inherit" size="sm" class="astryx-drawer-header-close-icon" />
            </template>
          </Button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Drawer/DrawerHeader.tsx（266 行）

/**
 * @file DrawerHeader.vue
 * @input title / subtitle / startContent / endContent / onOpenChange /
 *   endContentEdgeCompensation / hasDivider / xstyle / className / style
 * @output Drawer 头部：LayoutHeader 外壳 + `astryx-drawer-header` 行。
 *   与 DialogHeader 的差别（官方注释）：不移动焦点、不命名 Drawer
 *   （Drawer 的必填 `label` 命名）。
 * @position Drawer 子组件；组合在 Layout header 槽里使用。
 *
 * 官方内部 `LayoutHeader` 尚未移植，Vue 版复刻其 SSR 结构（同 DialogHeader）。
 * i18n：close 按钮 label/tooltip 走共享 translator（`@astryx.dialog.close`），英文兜底
 * 由 `generated-english/Drawer/DrawerHeader` 注册；Button tooltip 走 Tooltip 子系统。
 */

import {computed, useTemplateRef, useAttrs, useSlots, type CSSProperties} from 'vue';
import {cx, themeProps, toStyle, type XStyle} from '../../utils';
import {Button} from '../Button';
import {Heading} from '../Heading';
import {Icon} from '../Icon';
import {Text} from '../Text';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/Drawer/DrawerHeader.generated';
import type {DrawerHeaderProps} from './Drawer.types';

defineOptions({name: 'AstryxDrawerHeader', inheritAttrs: false});

registerEnglishFallback(english);
const t = useComponentTranslator();
const closeLabel = computed(() => t('@astryx.dialog.close'));

const props = withDefaults(defineProps<DrawerHeaderProps>(), {
  endContentEdgeCompensation: undefined,
  hasDivider: false,
});

const attrs = useAttrs();
const slots = useSlots();

const hasOpenChange = computed(() => typeof props.onOpenChange === 'function');

function isRenderable(value: unknown): boolean {
  return value != null && value !== false && value !== '' && typeof value !== 'boolean';
}

const hasSubtitle = computed(() => slots.subtitle != null || isRenderable(props.subtitle));
const hasStartContent = computed(
  () => slots['start-content'] != null || isRenderable(props.startContent),
);
const hasEndContent = computed(
  () => slots['end-content'] != null || isRenderable(props.endContent),
);

const shouldCompensateEndBlock = computed(() =>
  props.endContentEdgeCompensation == null
    ? hasOpenChange.value
    : props.endContentEdgeCompensation === 'block' ||
      props.endContentEdgeCompensation === 'all',
);
const shouldCompensateEndInline = computed(() =>
  props.endContentEdgeCompensation == null
    ? hasOpenChange.value
    : props.endContentEdgeCompensation === 'inline' ||
      props.endContentEdgeCompensation === 'all',
);

const callerClass = computed(() => attrs.class as string | undefined);
const callerStyle = computed(() => attrs.style as CSSProperties | undefined);

// Drawer 不提供 LayoutContainerContext（官方同样没有）；独立使用时无 data-container。
const container = computed(() => undefined as string | undefined);

const rootClass = computed(() =>
  cx(themeProps('layout-header').class, props.className, callerClass.value),
);

const rootStyle = computed(() => toStyle(props.xstyle as XStyle, props.style, callerStyle.value));

const rootAttrs = computed<Record<string, unknown>>(() => {
  const {class: _class, style: _style, ...rest} = attrs as Record<string, unknown>;
  return rest;
});

function handleClose(): void {
  props.onOpenChange?.(false);
}

void container;
const rootEl = useTemplateRef<HTMLDivElement>('rootEl');
defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  .astryx-layout-header {
    flex-shrink: 0;
  }

  .astryx-layout-header[data-divider='true'] {
    border-block-end-width: 1px;
    border-block-end-style: solid;
    border-block-end-color: var(--color-border);
  }

  .astryx-drawer-header__wrapper {
    box-sizing: border-box;
    max-width: var(--layout-content-width, none);
    margin-inline: auto;
    padding-inline-start: var(--layout-padding-own-outer-x, var(--layout-padding-outer-x, var(--spacing-4)));
    padding-inline-end: var(--layout-padding-own-outer-x, var(--layout-padding-outer-x, var(--spacing-4)));
    padding-block-start: var(--layout-padding-own-outer-y, var(--layout-padding-outer-y, var(--spacing-4)));
    padding-block-end: var(--layout-padding-inner-y, var(--spacing-4));
    --container-padding-inline-start: var(--layout-padding-own-outer-x, var(--layout-padding-outer-x, var(--spacing-4)));
    --container-padding-inline-end: var(--layout-padding-own-outer-x, var(--layout-padding-outer-x, var(--spacing-4)));
    --container-padding-block-start: var(--layout-padding-own-outer-y, var(--layout-padding-outer-y, var(--spacing-4)));
    --container-padding-block-end: var(--layout-padding-inner-y, var(--spacing-4));
  }

  .astryx-drawer-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--spacing-3);
    --_drawer-header-title-offset: calc(var(--size-element-md) / 2 - var(--spacing-2) - var(--text-heading-2-size) * var(--text-heading-2-leading) / 2);
    --_drawer-header-end-offset: 0px;
    margin-block: min(var(--_drawer-header-title-offset), var(--_drawer-header-end-offset), 0px);
  }

  .astryx-drawer-header--end-block-comp {
    --_drawer-header-end-offset: calc(-1 * var(--spacing-2));
  }

  .astryx-drawer-header--end-inline-comp {
    margin-inline-end: calc(-1 * var(--spacing-2));
  }

  .astryx-drawer-header-title-block {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-0);
    flex: 1;
    min-width: 0;
    margin-block: calc(var(--_drawer-header-title-offset) - min(var(--_drawer-header-title-offset), var(--_drawer-header-end-offset), 0px));
  }

  .astryx-drawer-header__actions {
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    flex-shrink: 0;
  }

  .astryx-drawer-header__start-slot {
    margin-block: calc(0px - min(var(--_drawer-header-title-offset), var(--_drawer-header-end-offset), 0px));
  }

  .astryx-drawer-header__end-slot {
    margin-block: calc(var(--_drawer-header-end-offset) - min(var(--_drawer-header-title-offset), var(--_drawer-header-end-offset), 0px));
  }
}
</style>
