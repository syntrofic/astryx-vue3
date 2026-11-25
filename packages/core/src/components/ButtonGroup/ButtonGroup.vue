<template>
  <div
    :ref="setRootEl"
    v-bind="rootAttrs()"
    role="group"
    :aria-label="label"
    :aria-disabled="isDisabled || undefined"
    :data-testid="getDataTestId(props)"
    @keydown="onGroupKeyDown"
    @focusin="onGroupFocus">
    <slot><GroupContent /></slot>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/ButtonGroup/ButtonGroup.tsx（265 行）

/**
 * @file ButtonGroup.vue
 * @input props: label / orientation / size / elevation / isDisabled / xstyle
 *   + 默认插槽（Button / IconButton 成员）
 * @output 连接式按钮组：根 `<div role="group">`，稳定类名
 *   `.astryx-button-group` + `data-size` / `data-orientation` / `data-elevation`；
 *   通过 ButtonGroupContext 把组状态交给成员 Button（圆角/分隔线/禁用/尺寸）。
 * @position 组容器 + 单 Tab 停靠点（roving tabindex）+ 方向键/Home/End 导航。
 *
 * DOM 与官方 SSR 逐节点一致（官方 `PressGroupContext` / `SizeProvider` 不产出
 * DOM，Vue 用 provide 等价）。
 *
 * 触摸呈现复用共享组按压跟踪；层内菜单按钮保留自己的按压。
 */

import {getDataTestId} from '../../utils/getDataTestId';
import {provideSize, useSize} from '../SizeContext';
import {computed, defineComponent, normalizeStyle, provide, ref, useAttrs, watch, type CSSProperties} from 'vue';
import {composeEventHandlers, cx, toStyle, themeProps, type ClassInput} from '../../utils';
import {useTouchPresentation} from '../../composables/useTouchPresentation';
import {isHTMLElement} from '../../composables/nodeType';
import {GROUP_PRESS_POINTERS, useGroupPressTracking} from '../../composables/useGroupPressTracking';
import {PressGroupContext} from '../../composables/pressGroupContext';
import {touchHitAreaStyles} from '../../internal/touchHitArea.stylex';
import {ButtonGroupContext} from './ButtonGroupContext';
import {useGroupFocus} from './useGroupFocus';
import type {ButtonGroupProps} from './ButtonGroup.types';

defineOptions({name: 'AstryxButtonGroup', inheritAttrs: false});

const props = withDefaults(defineProps<ButtonGroupProps>(), {
  orientation: 'horizontal',
  elevation: 'none',
  isDisabled: false,
});

const attrs = useAttrs();
const GroupContent = defineComponent({setup: () => () => props.children});

/** 官方 `useSize(sizeProp, 'md')`。 */
const size = useSize(() => props.size, 'md');
provideSize(size);

const touch = useTouchPresentation();
const tracksPress = computed(() => !props.isDisabled && touch.value.isTouch);

const themed = computed(() =>
  themeProps('button-group', {
    size: size.value,
    orientation: props.orientation,
    elevation: props.elevation,
  }),
);

function rootAttrs() {
  const {class: themeClass, ...data} = themed.value;
  const {class: callerClass, style: callerStyle, onKeydown: _keydown, onKeyDown: _keyDown,
    onFocus: _focus, ...rest} = attrs;
  return {
    ...rest,
    ...data,
    class: cx(themeClass,
      props.orientation === 'vertical' && 'astryx-button-group--vertical',
      tracksPress.value && 'astryx-button-group--tracking',
      tracksPress.value && touchHitAreaStyles.layerBelowChildren,
      props.className, callerClass as ClassInput),
    style: toStyle(props.xstyle,
      callerStyle == null ? undefined : normalizeStyle([callerStyle]) as CSSProperties),
  };
}

const groupEl = ref<HTMLDivElement | null>(null);
const {setGroupEl, handleKeyDown, handleFocus} = useGroupFocus(groupEl, () => props.orientation);
const {hitAreaRef} = useGroupPressTracking(groupEl, tracksPress);
watch(groupEl, hitAreaRef, {flush: 'post'});

function setRootEl(element: unknown): void {
  setGroupEl(isHTMLElement(element) ? element as HTMLDivElement : null);
}

function nativeHandlers<E extends Event>(listener: unknown): ((event: E) => void)[] {
  return (Array.isArray(listener) ? listener : [listener]).filter(
    (handler): handler is (event: E) => void => typeof handler === 'function',
  );
}

function onGroupKeyDown(event: KeyboardEvent): void {
  composeEventHandlers(...nativeHandlers<KeyboardEvent>(attrs.onKeydown ?? attrs.onKeyDown), handleKeyDown)(event);
}

function onGroupFocus(event: FocusEvent): void {
  composeEventHandlers(...nativeHandlers<FocusEvent>(attrs.onFocus), handleFocus)(event);
}

provide(ButtonGroupContext, {
  get orientation() { return props.orientation; },
  get isDisabled() { return props.isDisabled; },
});
provide(PressGroupContext, computed(() => tracksPress.value ? GROUP_PRESS_POINTERS : null));

/** 官方 `ref` 指向根 div；Vue 版暴露根元素。 */
defineExpose({el: groupEl});
</script>

<style>
@layer astryx-base {
  /* 官方 ButtonGroup.tsx styles.group / vertical / tracking / elevationStyles —— 逐条照抄。 */
  .astryx-button-group {
    display: inline-flex;
    align-items: stretch;
  }
  .astryx-button-group--vertical {
    flex-direction: column;
  }
  /* 触摸按压跟踪时，组根是命中层的 containing block。 */
  .astryx-button-group--tracking {
    position: relative;
  }
  .astryx-button-group[data-elevation='none'] {
    box-shadow: none;
  }
  .astryx-button-group[data-elevation='low'] {
    box-shadow: var(--shadow-low);
    border-radius: var(--radius-element);
  }
  .astryx-button-group[data-elevation='med'] {
    box-shadow: var(--shadow-med);
    border-radius: var(--radius-element);
  }
  .astryx-button-group[data-elevation='high'] {
    box-shadow: var(--shadow-high);
    border-radius: var(--radius-element);
  }
}
</style>
