<template>
  <Button
    v-if="isVisible"
    ref="buttonRef"
    :variant="'ghost'"
    :label="resolvedLabel"
    :is-icon-only="true"
    :class-name="props.className"
    :xstyle="props.xstyle"
    :aria-expanded="mobile.isMobileNavOpen ? 'true' : 'false'"
    :aria-controls="mobile.mobileNavId || undefined"
    :data-testid="getDataTestId(props) ?? 'mobile-nav-toggle'"
    @click="handleClick">
    <template #icon>
      <!-- 官方 `<Icon icon="menu" color="inherit" />` 不带 size，尺寸来自 Button 的
           `IconDefaultSizeProvider`（md 按钮 → sm 图标）。Vue 版 Button 尚未移植该
           icon-size 上下文（Button README TEMP-PENDING），这里显式传 `size="sm"`，
           保持与官方 SSR 相同的 data-size。 -->
      <slot><ToggleChildren v-if="hasChildren" /><Icon v-else icon="menu" color="inherit" size="sm" /></slot>
    </template>
  </Button>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/MobileNav/MobileNavToggle.tsx（121 行）

/**
 * @file MobileNavToggle.vue
 * @input children（自定义图标）/ label / data-testid / onClick
 * @output 汉堡开关按钮：读 AppShell 移动上下文，在断点以上 / 无上下文 /
 *   移动导航未启用时渲染 null；打开/关闭移动抽屉
 * @position MobileNav 模块；可放在组件树任意位置（TopNav、内容区、自定义 toolbar）。
 *
 * 已登记偏差（docs/parity/MobileNavToggle.md）：无（`aria-expanded`/`aria-controls`
 * 由组件拥有，调用方 onClick 在 toggle 之后执行，与官方一致）。
 */
defineOptions({name: 'MobileNavToggle', inheritAttrs: true});

import {getDataTestId} from '../../utils/getDataTestId';
import {computed, defineComponent, useTemplateRef, type VNodeChild} from 'vue';
import {isRenderableValue} from '../../utils/isRenderable';
import {Button} from '../Button';
import {Icon} from '../Icon';
import {useAppShellMobile} from '../AppShell';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/MobileNav/MobileNavToggle.generated';
import type {MobileNavToggleProps} from './MobileNavToggle.types';

registerEnglishFallback(english);

const props = withDefaults(defineProps<MobileNavToggleProps>(), {
  label: undefined,
});

const buttonRef = useTemplateRef<{el: HTMLElement | null}>('buttonRef');
const mobile = useAppShellMobile();
// ===== i18n（官方 generated-english/MobileNav/MobileNavToggle 同名 key） =====
const t = useComponentTranslator();
const resolvedLabel = computed(
  () => props.label ?? t('@astryx.mobileNav.toggle.open'),
);
/**
 * 官方 `icon={children ?? <Icon menu/>}`：`children` prop 替换默认汉堡图标（插槽优先）。
 * VNodeChild prop 缺省被 Vue 布尔转型为 false，isRenderableValue 判空对齐官方语义。
 */
const ToggleChildren = defineComponent({
  setup: () => () => props.children as VNodeChild,
});
const hasChildren = computed(() => isRenderableValue(props.children));
const isVisible = computed(() => mobile.isMobile && mobile.isMobileNavEnabled);

function handleClick(event: MouseEvent): void {
  mobile.toggleMobileNav();
  props.onClick?.(event);
}

defineExpose({el: computed(() => buttonRef.value?.el ?? null)});
</script>
