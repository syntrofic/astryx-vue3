<template>
  <div v-if="!isRail || hasRailIcon" ref="rowEl" :class="rootClass" :style="rootStyle">
    <Popover
      v-if="isRail && hasChildren"
      ref="railPopover"
      placement="end"
      alignment="start"
      :label="t('@astryx.sideNavItem.submenuLabel', {label})"
      :has-close-button="false"
      :has-auto-focus="railAutoFocus"
      :has-light-dismiss="true"
      :xstyle="popoverGap">
      <template #trigger="trigger">
        <button
          v-bind="railTriggerBindings(trigger)"
          type="button"
          :class="[rowClass, railClass, attrs.class]"
          :aria-label="railLabel"
          data-astryx-pressable=""
          @click="railHover.triggerProps.onClick"
          @mouseenter="railHover.triggerProps.onMouseEnter"
          @mouseleave="railHover.triggerProps.onMouseLeave">
          <RowIcon />
        </button>
      </template>
      <template #content>
        <div
          :class="styleKey('popoverSurface')"
          :ref="setRailMenu"
          @mouseenter="railHover.contentProps.onMouseEnter"
          @mouseleave="railHover.contentProps.onMouseLeave"
          @click="railPopover?.hide()">
          <div :class="styleKey('popoverHeader')">{{ label }}</div>
          <RailChildScope>
            <slot><RenderNode :node="children" /></slot>
          </RailChildScope>
        </div>
      </template>
    </Popover>

    <template v-else-if="isRail">
      <component
        :is="controlTag"
        :ref="setControlEl"
        v-bind="{...attrs, ...theme}"
        :type="isLink ? undefined : 'button'"
        :href="isLink ? href : undefined"
        :class="[rowClass, railClass, attrs.class]"
        :aria-current="isSelected ? 'page' : undefined"
        :aria-disabled="isDisabled || undefined"
        :aria-label="railLabel"
        :aria-describedby="railDescription"
        data-astryx-pressable=""
        @click="handleClick">
        <RowIcon />
      </component>
      <Tooltip
        :id="tooltipId"
        :anchor="isDisabled ? rowEl : controlEl"
        :content="label"
        focus-trigger="always"
        placement="end" />
    </template>

    <template v-else>
      <div v-if="hasRowWrapper" v-bind="theme" :class="rowClass" data-astryx-pressable="">
        <component :is="controlTag" :ref="setControlEl" v-bind="primaryBindings" :class="splitActionClass" @click="handleClick">
          <RowContent />
        </component>
        <button
          v-if="hasIndependentToggle"
          type="button"
          :class="styleKey('expandToggle')"
          :aria-label="toggleLabel"
          :aria-expanded="!isItemCollapsed"
          :aria-controls="childrenId"
          data-astryx-pressable=""
          @click.stop.prevent="toggleItemCollapse">
          <Chevron />
        </button>
        <span v-if="hasActions" :class="styleKey('actions')">
          <SizeProvider value="sm">
            <slot name="actions"><RenderNode :node="actions" /></slot>
          </SizeProvider>
        </span>
      </div>
      <component
        v-else
        :is="controlTag"
        :ref="setControlEl"
        v-bind="{...primaryBindings, ...theme}"
        :class="[rowClass, attrs.class]"
        data-astryx-pressable=""
        @click="handleClick">
        <RowContent />
      </component>

      <div
        v-if="hasChildren"
        :id="childrenId"
        role="group"
        :aria-labelledby="childLabelId"
        :aria-hidden="isItemCollapsed"
        :inert="isItemCollapsed || undefined"
        :class="[styleKey('childrenCollapsible'), isItemCollapsed && styleKey('childrenCollapsed')]">
        <div :class="styleKey('childrenInner')">
          <span :id="childLabelId" hidden>{{ label }}</span>
          <NestedChildScope>
            <slot><RenderNode :node="children" /></slot>
          </NestedChildScope>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.

import {
  computed, defineComponent, h, provide, ref, useAttrs, useId, useSlots, watch,
  type CSSProperties, type VNodeChild,
} from 'vue';
import {cx, themeProps, toStyle} from '../../utils';
import {isRenderableValue} from '../../utils/isRenderable';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/SideNav/SideNavItem.generated';
import {useCloseMobileDrawerOnActivate} from '../AppShell/useCloseMobileDrawerOnActivate';
import {Icon, renderIconSlot} from '../Icon';
import {resolveAnchor} from '../Layer';
import {RenderNode} from '../Layout/contexts';
import {useLinkComponent} from '../Link';
import {Popover, type PopoverTriggerRenderProps} from '../Popover';
import {useMenuHover} from '../DropdownMenu/useMenuHover';
import {SizeProvider} from '../SizeContext';
import {Tooltip} from '../Tooltip';
import {
  SideNavCollapseContext, SideNavItemDepthContext, useSideNavCollapse,
  useSideNavFocusTargets, useSideNavItemDepth, useSideNavRenderMode,
} from './sideNavContexts';
import type {SideNavItemProps} from './SideNavItem.types';
import {sideNavStyleKey as styleKey} from './sideNavStyles';

registerEnglishFallback(english);
defineOptions({name: 'SideNavItem', inheritAttrs: false});

const props = withDefaults(defineProps<SideNavItemProps>(), {
  isSelected: false,
  isDisabled: false,
  size: 'md',
});

const attrs = useAttrs();
const slots = useSlots();
const t = useComponentTranslator();
const id = useId();
const tooltipId = useId();
const rowEl = ref<HTMLElement | null>(null);
const controlEl = ref<HTMLElement | null>(null);
const railPopover = ref<InstanceType<typeof Popover> | null>(null);

const collapse = useSideNavCollapse();
const isRail = computed(() => collapse.value.isCollapsed);
const depth = useSideNavItemDepth();
const renderMode = useSideNavRenderMode();
const closeDrawer = useCloseMobileDrawerOnActivate(
  () => renderMode.value === 'drawer' || renderMode.value === 'drawer-content',
);

const LinkComponent = useLinkComponent(computed(() => props.as));
const isLink = computed(() => !!props.href && !props.isDisabled);
const controlTag = computed(() => isLink.value ? LinkComponent.value : 'button');
const hasRailIcon = computed(() => isRenderableValue(props.icon) || !!slots.icon);
const focusTargets = useSideNavFocusTargets();
watch([rowEl, hasRailIcon, () => depth.value], ([element, hasIcon, level], _previous, onCleanup) => {
  if (element != null && focusTargets != null) {
    onCleanup(focusTargets.registerRow(element, hasIcon && level === 0));
  }
}, {flush: 'post'});
const hasChildren = computed(() => isRenderableValue(props.children) || !!slots.default);
const hasActions = computed(() => isRenderableValue(props.actions) || !!slots.actions);
const hasEndContent = computed(() => isRenderableValue(props.endContent) || !!slots.endContent);

const collapseConfig = computed(() =>
  typeof props.collapsible === 'object' ? props.collapsible : undefined,
);
const uncontrolledCollapsed = ref(collapseConfig.value?.defaultIsCollapsed ?? false);
const isItemCollapsible = computed(() => hasChildren.value && props.collapsible !== false);
const isItemCollapsed = computed(() => isItemCollapsible.value &&
  (collapseConfig.value?.isCollapsed ?? uncontrolledCollapsed.value));
const hasIndependentToggle = computed(() => isItemCollapsible.value && (!!props.href || !!props.onClick));
const hasRowWrapper = computed(() => hasIndependentToggle.value || hasActions.value);
const childrenId = `${id}-children`;
const childLabelId = `${id}-label`;
const toggleLabel = computed(() => t(
  isItemCollapsed.value ? '@astryx.sideNavItem.expand' : '@astryx.sideNavItem.collapse',
  {label: props.label},
));

const railLabel = computed(() => {
  const label = attrs['aria-label'];
  return typeof label === 'string' && label.trim() ? label : props.label;
});
const railDescription = computed(() =>
  [attrs['aria-describedby'], tooltipId].filter(Boolean).join(' '),
);

const theme = computed(() => themeProps('side-nav-item', {
  size: props.size,
  selected: props.isSelected ? 'selected' : null,
  disabled: props.isDisabled ? 'disabled' : null,
}));
const rootClass = styleKey('SideNavItem.styles.root');
const rootStyle = computed(() => toStyle(props.xstyle));
const rowClass = computed(() => cx(
  theme.value.class,
  'astryx-side-nav-item__item',
  `astryx-side-nav-item__item-${props.size}`,
  props.isSelected && 'astryx-side-nav-item__selected',
  props.isDisabled && 'astryx-side-nav-item__disabled',
));
const railClass = computed(() => [
  styleKey('itemCollapsed'),
  props.size === 'sm' && styleKey('itemCollapsedSm'),
  props.size === 'lg' && styleKey('itemCollapsedLg'),
]);
const splitActionClass = computed(() => [styleKey('splitAction'), attrs.class]);
const popoverGap: CSSProperties = {
  marginInlineStart: 'var(--spacing-1)',
  marginInlineEnd: 'var(--spacing-1)',
};

const primaryIndent = computed<CSSProperties | undefined>(() => {
  if (depth.value <= 0) return;
  const depthOffset = `${depth.value} * var(--spacing-6)`;
  const base = props.size === 'sm' ? 'var(--spacing-1)' : 'var(--spacing-2)';
  return {paddingInlineStart: hasRowWrapper.value
    ? `calc(${depthOffset})`
    : `calc(${base} + ${depthOffset})`};
});
const primaryBindings = computed(() => ({
  ...attrs,
  href: isLink.value ? props.href : undefined,
  type: isLink.value ? undefined : 'button',
  style: toStyle(primaryIndent.value, attrs.style as CSSProperties | undefined),
  'aria-current': props.isSelected ? 'page' : undefined,
  'aria-disabled': props.isDisabled || undefined,
  'aria-expanded': isItemCollapsible.value && !hasIndependentToggle.value
    ? !isItemCollapsed.value
    : undefined,
  'aria-controls': isItemCollapsible.value && !hasIndependentToggle.value ? childrenId : undefined,
}));

const RowIcon = defineComponent({
  setup: () => () => {
    const selected = props.isSelected ? slots.selectedIcon?.() ?? props.selectedIcon : undefined;
    const icon = isRenderableValue(selected) ? selected : slots.icon?.() ?? props.icon;
    if (!isRenderableValue(icon)) return null;
    const node = renderIconSlot(icon as Parameters<typeof renderIconSlot>[0], {
      size: 'sm',
      color: props.isSelected ? 'inherit' : props.isDisabled ? 'disabled' : 'secondary',
    });
    return isRail.value ? node : h('span', {class: styleKey('icon')}, [node]);
  },
});
const Chevron = defineComponent({
  setup: () => () => h(Icon, {
    icon: 'chevronDown',
    size: 'lg',
    color: 'inherit',
    class: [
      styleKey('expandChevron'),
      !hasIndependentToggle.value && styleKey('expandChevronInRow'),
      !isItemCollapsed.value && styleKey('expandChevronExpanded'),
    ],
  }),
});
const RowContent = defineComponent({
  setup: () => () => [
    h(RowIcon),
    h('span', {class: styleKey('label')}, props.label),
    hasEndContent.value
      ? h('span', {class: styleKey('SideNavItem.styles.endContent')},
          [slots.endContent?.() ?? (props.endContent as VNodeChild)])
      : null,
    isItemCollapsible.value && !hasIndependentToggle.value ? h(Chevron) : null,
  ],
});
const NestedChildScope = defineComponent({
  setup(_, {slots}) {
    provide(SideNavItemDepthContext, computed(() => depth.value + 1));
    return () => slots.default?.();
  },
});
const RailChildScope = defineComponent({
  setup(_, {slots}) {
    provide(SideNavCollapseContext, computed(() => ({
      isCollapsed: false, isCollapsible: false, toggle: () => {},
    })));
    provide(SideNavItemDepthContext, ref(0));
    return () => slots.default?.();
  },
});

function setControlEl(target: unknown): void {
  controlEl.value = resolveAnchor(target);
}
function toggleItemCollapse(): void {
  const config = collapseConfig.value;
  const next = !isItemCollapsed.value;
  if (config?.isCollapsed === undefined) uncontrolledCollapsed.value = next;
  config?.onCollapsedChange?.(next);
}
function handleClick(event: MouseEvent): void {
  if (props.isDisabled) {
    event.preventDefault();
    return;
  }
  if (!isRail.value && isItemCollapsible.value && !hasIndependentToggle.value) {
    event.preventDefault();
    toggleItemCollapse();
    return;
  }
  props.onClick?.(event);
  closeDrawer(event);
}

const railAutoFocus = ref(true);
const railHover = useMenuHover(() => ({
  show: options => {
    railAutoFocus.value = options?.skipAutoFocus !== true;
    railPopover.value?.show();
  },
  hide: () => railPopover.value?.hide(),
  isOpen: railPopover.value?.isOpen ?? false,
  isEnabled: isRail.value && hasChildren.value && !props.isDisabled,
  clickGuardMs: 0,
  ownsFocus: false,
}));

function railTriggerBindings(trigger: PopoverTriggerRenderProps) {
  const {onClick: _onClick, ref: triggerRef, ...aria} = trigger;
  return {
    ...attrs,
    ...aria,
    ...theme.value,
    ref: (value: unknown) => {
      const element = resolveAnchor(value);
      controlEl.value = element;
      triggerRef(element);
      railHover.setTriggerEl(element);
    },
  };
}

function setRailMenu(value: unknown): void {
  railHover.menuRef.value = resolveAnchor(value);
}

defineExpose({el: controlEl});
</script>
