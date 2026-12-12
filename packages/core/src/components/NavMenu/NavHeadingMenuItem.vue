<script setup lang="ts">
import {computed, shallowRef, type ComponentPublicInstance} from 'vue';
import {useFocusAcrossSwap} from '../../composables/useFocusAcrossSwap';
import {themeProps, toStyle} from '../../utils';
import {renderIconSlot} from '../Icon';
import {resolveAnchor} from '../Layer/resolveAnchor';
import {useLinkComponent} from '../Link/useLinkComponent';
import {Text} from '../Text';
import RenderNode, {isRenderableValue} from '../TopNav/renderNode';
import {useNavHeadingMenuContext} from './NavMenuContext';
import type {NavHeadingMenuItemProps} from './NavHeadingMenuItem.types';

defineOptions({name: 'NavHeadingMenuItem'});
const props = withDefaults(defineProps<NavHeadingMenuItemProps>(), {isDisabled: false});
const context = useNavHeadingMenuContext();
const size = computed(() => context?.size ?? 'md');
const theme = computed(() => themeProps('nav-heading-menu-item', {size: size.value}));
const link = useLinkComponent();
const tag = computed(() => props.href ? (props.isDisabled ? 'a' : link.value) : 'div');
const element = shallowRef<HTMLElement | null>(null);
useFocusAcrossSwap(element, () => tag.value);

function setElement(value: Element | ComponentPublicInstance | null): void {
  element.value = resolveAnchor(value);
}

function handleClick(event: MouseEvent): void {
  if (props.isDisabled) {
    event.preventDefault();
    return;
  }
  props.onClick?.();
  context?.closeMenu();
}

function handleMouseDown(event: MouseEvent): void {
  props.onMouseDown?.(event);
  if (props.isDisabled) event.preventDefault();
}

const iconNode = computed(() => renderIconSlot(props.icon, {size: 'sm', color: 'secondary'}));
defineExpose({el: element});
</script>

<template>
  <component
    :is="tag"
    :ref="setElement"
    v-bind="theme"
    role="menuitem"
    tabindex="-1"
    :aria-disabled="isDisabled || undefined"
    :href="isDisabled ? undefined : href"
    :draggable="href != null ? false : undefined"
    :class="[className, `astryx-nav-heading-menu-item--${size}`, isDisabled && 'astryx-nav-heading-menu-item--disabled']"
    :style="toStyle(xstyle, style)"
    @click="handleClick"
    @mousedown="handleMouseDown">
    <RenderNode :node="iconNode" />
    <span class="astryx-nav-heading-menu-item__content">
      <Text v-if="typeof label === 'string'" type="body" :max-lines="1">{{ label }}</Text>
      <RenderNode v-else :node="label" />
      <Text v-if="isRenderableValue(description)" type="supporting" :max-lines="1">
        <RenderNode :node="description" />
      </Text>
    </span>
  </component>
</template>

<style>
@layer astryx-base {
  .astryx-nav-heading-menu-item {
    outline-offset: calc(-1 * var(--focus-outline-width));
    box-sizing: border-box;
    user-select: none;
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    width: 100%;
    border-radius: var(--radius-element);
    font-family: var(--font-family-body);
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
    color: var(--color-text-primary);
    background-color: transparent;
    border-width: 0;
    border-style: none;
    cursor: pointer;
    text-align: start;
    outline: none;
    text-decoration: none;
  }
  .astryx-nav-heading-menu-item:focus { background-color: var(--color-overlay-hover); }
  @media (hover: hover) {
    .astryx-nav-heading-menu-item:hover:where(:not(:disabled, [aria-disabled="true"])) {
      background-color: var(--color-overlay-hover);
    }
  }
  .astryx-nav-heading-menu-item--disabled { opacity: 0.5; cursor: default; }
  .astryx-nav-heading-menu-item__content { display: flex; flex-direction: column; flex: 1; min-width: 0; }
  .astryx-nav-heading-menu-item--sm { padding-block: var(--spacing-1); padding-inline: var(--spacing-2); }
  .astryx-nav-heading-menu-item--md { padding-block: var(--spacing-2); padding-inline: var(--spacing-2); }
  .astryx-nav-heading-menu-item--lg { padding-block: var(--spacing-3); padding-inline: var(--spacing-3); }
}
</style>
