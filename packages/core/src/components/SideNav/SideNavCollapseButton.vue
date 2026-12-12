<template>
  <Button
    v-if="isCollapsible && !isMobile"
    ref="rootEl"
    :label="resolvedLabel"
    :aria-controls="railId"
    :aria-expanded="!collapse.isCollapsed"
    variant="ghost"
    :size="props.size"
    is-icon-only
    :icon="props.children ?? chevronIcon"
    :xstyle="props.xstyle"
    @click="handleClick">
    <template v-if="$slots.default" #icon><slot /></template>
  </Button>
</template>

<script setup lang="ts">
import {computed, h, isRef, useTemplateRef, watch} from 'vue';
import {Button} from '../Button';
import {Icon} from '../Icon';
import {resolveAnchor} from '../Layer';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/SideNav/SideNavCollapseButton.generated';
import type {SideNavCollapseButtonProps} from './SideNavCollapseButton.types';
import {useAppShellMobile} from '../AppShell/AppShellMobileContext';
import {useSideNavCollapse, useSideNavFocusTargets} from './sideNavContexts';

registerEnglishFallback(english);

/**
 * SideNavCollapseButton — 折叠/展开侧栏的图标按钮。
 *
 * 官方来源：`@astryxdesign/core@0.7.17 src/SideNav/SideNavCollapseButton.tsx`。
 * 不在可折叠 SideNav 内（或移动端）时渲染 null（与官方一致）。
 *
 * RTL：官方把 `rtlStyles.mirror` 放在包裹 chevron 的独立 span 上（不能和
 * 状态旋转 `rotate(180deg)` 合并——两者都是 transform，会互相覆盖）。Vue 版
 * 结构相同：`.astryx-side-nav__chevron-mirror`（mirror/居中）包
 * `.astryx-side-nav__side-nav-collapse-button-styles-chevron`（transition）+
 * `.astryx-side-nav__chevron-collapsed`（收起时旋转）。样式在同目录 SideNav.vue
 * 的 `@layer astryx-base` 里（家族共享样式块）。
 */
defineOptions({name: 'SideNavCollapseButton', inheritAttrs: true});

// 官方默认 size='sm'（Button 的 icon-only 折叠按钮尺寸）。
const props = withDefaults(defineProps<SideNavCollapseButtonProps>(), {
  children: undefined,
  size: 'sm',
});

const rootEl = useTemplateRef<InstanceType<typeof Button> | null>('rootEl');
const contextCollapse = useSideNavCollapse();
function externalCollapse() {
  const source = props.handleRef;
  return (isRef(source) ? source.value : source?.current)?.getCollapseState();
}
const collapse = computed(() => {
  const controlled = props.collapsible;
  if (controlled != null) {
    return {
      isCollapsed: controlled.isCollapsed ?? false,
      isCollapsible: true,
      toggle: () => controlled.onCollapsedChange?.(!controlled.isCollapsed),
    };
  }
  if (props.handleRef == null) return contextCollapse.value;
  const state = externalCollapse();
  return {
    isCollapsed: state?.isCollapsed ?? false,
    isCollapsible: state?.isCollapsible ?? true,
    toggle: () => externalCollapse()?.toggle(),
  };
});
function handleClick(event: MouseEvent): void {
  props.onClick?.(event);
  if (!event.defaultPrevented) collapse.value.toggle();
}
const isInSideNav = computed(() => props.collapsible == null && props.handleRef == null);
const focusTargets = useSideNavFocusTargets();
const railId = computed(() => {
  if (props.collapsible != null) return undefined;
  if (props.handleRef == null) return focusTargets?.railId;
  const state = externalCollapse();
  return state && 'railId' in state && typeof state.railId === 'string' ? state.railId : undefined;
});
watch([rootEl, isInSideNav], ([node, inside], _previous, onCleanup) => {
  const element = resolveAnchor(node);
  if (element != null && focusTargets != null && inside) {
    onCleanup(focusTargets.registerToggle(element));
  }
}, {flush: 'post'});
const mobile = useAppShellMobile();
const isCollapsible = computed(() => collapse.value.isCollapsible);
const isMobile = computed(() => mobile.isMobile);
// ===== i18n（官方 generated-english/SideNav/SideNavCollapseButton 同名 key） =====
const t = useComponentTranslator();
const resolvedLabel = computed(
  () =>
    props.label ??
    (collapse.value.isCollapsed
      ? t('@astryx.sideNavCollapseButton.expandSidebar')
      : t('@astryx.sideNavCollapseButton.collapseSidebar')),
);

/** 官方 `<span class=chevronMirror><Icon icon="chevronLeft" size="sm" color="inherit"/></span>`。 */
const chevronIcon = computed(() =>
  h('span', {class: 'astryx-side-nav__chevron-mirror'}, [
    h(Icon, {
      icon: 'chevronLeft',
      size: 'sm',
      color: 'inherit',
      class: collapse.value.isCollapsed
        ? 'astryx-side-nav__side-nav-collapse-button-styles-chevron astryx-side-nav__chevron-collapsed'
        : 'astryx-side-nav__side-nav-collapse-button-styles-chevron',
    }),
  ]),
);

defineExpose({el: computed(() => resolveAnchor(rootEl.value))});
</script>
