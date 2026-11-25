// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Overlay/useOverlay.tsx

/**
 * @file useOverlay.ts
 * @input content / showOn / isOpen / scrim / position / align（支持响应式 getter）
 * @output containerRef、containerProps、遮罩 element、renderOverlay、触摸切换状态
 * @position Overlay 核心 composable（官方 hook 的 Vue 投影）。
 *
 * 官方语义（保留）：
 * - 可见性优先级：受控 isOpen > 触摸设备上的 hover 模式切换 > CSS 驱动。
 * - 容器获得 overlay scope 标记（CSS 祖先 hover/focus 选择器依赖）与
 *   position:relative + overflow:clip。
 *
 * Vue ↔ React 语义差异（登记 docs/parity/Overlay.md）：
 * - 官方 useSyncExternalStore 读 `(hover: none)`；Vue 版用共享 useMediaQuery，
 *   首帧取 serverDefault=false、挂载后校正（与官方 hydration 语义等价）。
 * - 官方返回预渲染 ReactElement；Vue 返回 `ComputedRef<VNode|null>`。
 */

import {computed, h, ref, shallowRef, toValue, type ComputedRef, type VNode} from 'vue';
import {useClickableContainer} from '../../composables/useClickableContainer';
import {useMediaQuery} from '../../composables/useMediaQuery';
import {resolveAnchor} from '../Layer/resolveAnchor';
import OverlayScrim from './OverlayScrim.vue';
import './overlayContainer.css';
import type {
  OverlayAlign,
  OverlayContainerProps,
  OverlayContent,
  OverlayPosition,
  OverlayScrimMode,
  OverlayShowOn,
  UseOverlayOptions,
  UseOverlayResult,
} from './Overlay.types';

export function useOverlay(options: UseOverlayOptions = {}): UseOverlayResult {
  const showOn = computed<OverlayShowOn>(() => toValue(options.showOn ?? 'always'));
  const scrim = computed<OverlayScrimMode>(() => toValue(options.scrim ?? 'dark'));
  const position = computed<OverlayPosition>(() =>
    toValue(options.position ?? 'fill'),
  );
  const align = computed<OverlayAlign>(() => toValue(options.align ?? 'end'));
  const isOpenProp = computed(() => toValue(options.isOpen));

  const containerEl = shallowRef<HTMLElement | null>(null);
  const containerRef: UseOverlayResult['containerRef'] = (target): void => {
    containerEl.value = resolveAnchor(target);
  };

  const isTouchDevice = useMediaQuery('(hover: none)', false);
  const touchOpen = ref(false);

  const isHoverMode = computed(
    () => showOn.value === 'hover' || showOn.value === 'hover-or-focus',
  );
  const needsTouchToggle = computed(() => isTouchDevice.value && isHoverMode.value);

  function toggle(): void {
    touchOpen.value = !touchOpen.value;
  }

  const interaction = useClickableContainer(() => ({
    containerRef: containerEl,
    disabled: !needsTouchToggle.value,
    onClick: toggle,
  }));

  function handleClick(event?: MouseEvent): void {
    if (event) interaction.onClick(event);
    else if (needsTouchToggle.value) toggle();
  }

  function handleMouseUp(event?: MouseEvent): void {
    if (event) interaction.onMouseUp(event);
  }

  /** 官方 effectiveIsOpen 解析：受控 > 触摸切换 > undefined（CSS 驱动）。 */
  const effectiveIsOpen = computed<boolean | undefined>(() => {
    if (isOpenProp.value !== undefined) {
      return isOpenProp.value;
    }
    return needsTouchToggle.value ? touchOpen.value : undefined;
  });

  const containerProps: OverlayContainerProps = {
    class: 'astryx-overlay__scope',
    className: 'astryx-overlay__scope',
    style: undefined,
    get onClick() {
      return needsTouchToggle.value ? interaction.onClick : undefined;
    },
    get onMouseUp() {
      return needsTouchToggle.value ? interaction.onMouseUp : undefined;
    },
    get onMouseup() {
      return needsTouchToggle.value ? interaction.onMouseUp : undefined;
    },
  };

  const renderOverlay = (content: OverlayContent): VNode =>
    h(
      OverlayScrim,
      {
        scrim: scrim.value,
        position: position.value,
        align: align.value,
        showOn: showOn.value,
        isOpen: effectiveIsOpen.value,
      },
      {default: () => content},
    );

  const element: ComputedRef<VNode | null> = computed(() => {
    const content = toValue(options.content);
    return content != null ? renderOverlay(content) : null;
  });

  return {
    containerRef,
    containerProps,
    element,
    renderOverlay,
    effectiveIsOpen,
    handleClick,
    handleMouseUp,
  };
}
